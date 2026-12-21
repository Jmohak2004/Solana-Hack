use solana_program::program_error::ProgramError;

#[repr(u32)]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum TandemError {
    InvalidInstruction = 0,
    InvalidTerms = 1,
    Unauthorized = 2,
    InvalidState = 3,
    DeadlinePassed = 4,
    ReviewActive = 5,
    InvalidAccount = 6,
    ArithmeticOverflow = 7,
    InvalidTokenAccount = 8,
    InsufficientVaultBalance = 9,
    DeadlineNotReached = 10,
}

impl From<TandemError> for ProgramError {
    fn from(value: TandemError) -> Self {
        Self::Custom(value as u32)
    }
}
