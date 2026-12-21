use crate::error::TandemError;
use solana_program::{program_error::ProgramError, pubkey::Pubkey};

pub const MAX_ACCEPT_SECONDS: i64 = 30 * 24 * 60 * 60;
pub const MIN_REVIEW_SECONDS: i64 = 1;
pub const MAX_REVIEW_SECONDS: i64 = 7 * 24 * 60 * 60;

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Terms {
    pub nonce: [u8; 16],
    pub evidence: [u8; 32],
    pub amount: u64,
    pub accept_deadline: i64,
    pub review_seconds: i64,
}

impl Terms {
    pub fn validate(
        &self,
        now: i64,
        sender: &Pubkey,
        receiver: &Pubkey,
    ) -> Result<(), ProgramError> {
        let max_deadline = now
            .checked_add(MAX_ACCEPT_SECONDS)
            .ok_or(TandemError::ArithmeticOverflow)?;
        if self.amount == 0
            || self.nonce == [0; 16]
            || self.evidence == [0; 32]
            || self.accept_deadline <= now
            || self.accept_deadline > max_deadline
            || !(MIN_REVIEW_SECONDS..=MAX_REVIEW_SECONDS).contains(&self.review_seconds)
            || sender == receiver
            || *receiver == Pubkey::default()
        {
            return Err(TandemError::InvalidTerms.into());
        }
        Ok(())
    }
}
