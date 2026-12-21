use crate::{error::TandemError, terms::Terms};
use solana_program::program_error::ProgramError;

#[derive(Debug, Eq, PartialEq)]
pub enum Instruction {
    Fund(Terms),
    Accept,
    Cancel,
    Decline,
    Release,
    Settle,
    RefundExpired,
}

impl Instruction {
    pub fn unpack(data: &[u8]) -> Result<Self, ProgramError> {
        let (&tag, body) = data.split_first().ok_or(TandemError::InvalidInstruction)?;
        match (tag, body.len()) {
            (0, 72) => Ok(Self::Fund(Terms {
                nonce: body[0..16].try_into().unwrap(),
                evidence: body[16..48].try_into().unwrap(),
                amount: u64::from_le_bytes(body[48..56].try_into().unwrap()),
                accept_deadline: i64::from_le_bytes(body[56..64].try_into().unwrap()),
                review_seconds: i64::from_le_bytes(body[64..72].try_into().unwrap()),
            })),
            (1, 0) => Ok(Self::Accept),
            (2, 0) => Ok(Self::Cancel),
            (3, 0) => Ok(Self::Decline),
            (4, 0) => Ok(Self::Release),
            (5, 0) => Ok(Self::Settle),
            (6, 0) => Ok(Self::RefundExpired),
            _ => Err(TandemError::InvalidInstruction.into()),
        }
    }
}
