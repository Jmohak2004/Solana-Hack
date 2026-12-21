use crate::{
    error::TandemError,
    instruction::Instruction,
    state::{Payment, Status},
};
use solana_program::{program_error::ProgramError, pubkey::Pubkey};

pub enum Outcome {
    Accepted,
    PayReceiver,
    RefundSender,
}

fn require_role(actor: &Pubkey, expected: &Pubkey) -> Result<(), ProgramError> {
    if actor != expected {
        return Err(TandemError::Unauthorized.into());
    }
    Ok(())
}

impl Payment {
    pub fn transition(
        &mut self,
        action: &Instruction,
        actor: &Pubkey,
        now: i64,
    ) -> Result<Outcome, ProgramError> {
        let (status, outcome) = match (self.status, action) {
            (Status::Funded, Instruction::Accept) => {
                require_role(actor, &self.receiver)?;
                if now >= self.terms.accept_deadline {
                    return Err(TandemError::DeadlinePassed.into());
                }
                self.unlock_at = now
                    .checked_add(self.terms.review_seconds)
                    .ok_or(TandemError::ArithmeticOverflow)?;
                self.accepted_at = now;
                (Status::Accepted, Outcome::Accepted)
            }
            (Status::Funded, Instruction::Cancel) => {
                require_role(actor, &self.sender)?;
                if now >= self.terms.accept_deadline {
                    return Err(TandemError::DeadlinePassed.into());
                }
                (Status::Cancelled, Outcome::RefundSender)
            }
            (Status::Accepted, Instruction::Cancel) => {
                require_role(actor, &self.sender)?;
                if now >= self.unlock_at {
                    return Err(TandemError::DeadlinePassed.into());
                }
                (Status::Cancelled, Outcome::RefundSender)
            }
            (Status::Funded, Instruction::Decline) => {
                require_role(actor, &self.receiver)?;
                if now >= self.terms.accept_deadline {
                    return Err(TandemError::DeadlinePassed.into());
                }
                (Status::Declined, Outcome::RefundSender)
            }
            (Status::Accepted, Instruction::Decline) => {
                require_role(actor, &self.receiver)?;
                if now >= self.unlock_at {
                    return Err(TandemError::DeadlinePassed.into());
                }
                (Status::Declined, Outcome::RefundSender)
            }
            (Status::Accepted, Instruction::Release) => {
                require_role(actor, &self.sender)?;
                (Status::Settled, Outcome::PayReceiver)
            }
            (Status::Accepted, Instruction::Settle) => {
                if now < self.unlock_at {
                    return Err(TandemError::ReviewActive.into());
                }
                (Status::Settled, Outcome::PayReceiver)
            }
            (Status::Funded, Instruction::RefundExpired) => {
                if now < self.terms.accept_deadline {
                    return Err(TandemError::DeadlineNotReached.into());
                }
                (Status::Expired, Outcome::RefundSender)
            }
            _ => return Err(TandemError::InvalidState.into()),
        };
        self.status = status;
        if status != Status::Accepted {
            self.finalized_at = now;
        }
        Ok(outcome)
    }
}
