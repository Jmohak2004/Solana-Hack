use crate::{error::TandemError, terms::Terms};
use solana_program::{program_error::ProgramError, pubkey::Pubkey};

pub const PAYMENT_SEED: &[u8] = b"payment-v1";
pub const VAULT_SEED: &[u8] = b"vault-v1";
pub const MAGIC: &[u8; 8] = b"TANDEM01";
pub const PAYMENT_SIZE: usize = 212;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u8)]
pub enum Status {
    Funded = 1,
    Accepted = 2,
    Settled = 3,
    Cancelled = 4,
    Declined = 5,
    Expired = 6,
}

impl TryFrom<u8> for Status {
    type Error = ProgramError;
    fn try_from(value: u8) -> Result<Self, Self::Error> {
        match value {
            1 => Ok(Self::Funded),
            2 => Ok(Self::Accepted),
            3 => Ok(Self::Settled),
            4 => Ok(Self::Cancelled),
            5 => Ok(Self::Declined),
            6 => Ok(Self::Expired),
            _ => Err(TandemError::InvalidState.into()),
        }
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Payment {
    pub bump: u8,
    pub vault_bump: u8,
    pub status: Status,
    pub sender: Pubkey,
    pub receiver: Pubkey,
    pub mint: Pubkey,
    pub terms: Terms,
    pub created_at: i64,
    pub accepted_at: i64,
    pub unlock_at: i64,
    pub finalized_at: i64,
}

impl Payment {
    pub fn unpack(data: &[u8]) -> Result<Self, ProgramError> {
        if data.len() != PAYMENT_SIZE || &data[..8] != MAGIC || data[11] != 0 {
            return Err(TandemError::InvalidAccount.into());
        }
        let key =
            |offset: usize| Pubkey::new_from_array(data[offset..offset + 32].try_into().unwrap());
        let int = |offset: usize| i64::from_le_bytes(data[offset..offset + 8].try_into().unwrap());
        Ok(Self {
            bump: data[8],
            vault_bump: data[9],
            status: data[10].try_into()?,
            sender: key(12),
            receiver: key(44),
            mint: key(76),
            terms: Terms {
                nonce: data[108..124].try_into().unwrap(),
                evidence: data[124..156].try_into().unwrap(),
                amount: u64::from_le_bytes(data[156..164].try_into().unwrap()),
                accept_deadline: int(172),
                review_seconds: int(180),
            },
            created_at: int(164),
            accepted_at: int(188),
            unlock_at: int(196),
            finalized_at: int(204),
        })
    }

    pub fn pack(&self, data: &mut [u8]) -> Result<(), ProgramError> {
        if data.len() != PAYMENT_SIZE {
            return Err(TandemError::InvalidAccount.into());
        }
        data.fill(0);
        data[..8].copy_from_slice(MAGIC);
        data[8] = self.bump;
        data[9] = self.vault_bump;
        data[10] = self.status as u8;
        data[12..44].copy_from_slice(self.sender.as_ref());
        data[44..76].copy_from_slice(self.receiver.as_ref());
        data[76..108].copy_from_slice(self.mint.as_ref());
        data[108..124].copy_from_slice(&self.terms.nonce);
        data[124..156].copy_from_slice(&self.terms.evidence);
        data[156..164].copy_from_slice(&self.terms.amount.to_le_bytes());
        data[164..172].copy_from_slice(&self.created_at.to_le_bytes());
        data[172..180].copy_from_slice(&self.terms.accept_deadline.to_le_bytes());
        data[180..188].copy_from_slice(&self.terms.review_seconds.to_le_bytes());
        data[188..196].copy_from_slice(&self.accepted_at.to_le_bytes());
        data[196..204].copy_from_slice(&self.unlock_at.to_le_bytes());
        data[204..212].copy_from_slice(&self.finalized_at.to_le_bytes());
        Ok(())
    }
}
