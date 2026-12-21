use crate::{
    error::TandemError,
    state::{Payment, PAYMENT_SEED, VAULT_SEED},
};
use solana_program::{
    account_info::AccountInfo, program::invoke_signed, program_error::ProgramError, pubkey::Pubkey,
    rent::Rent, system_instruction, system_program, sysvar::Sysvar,
};

pub fn require_signer(account: &AccountInfo) -> Result<(), ProgramError> {
    if !account.is_signer {
        return Err(ProgramError::MissingRequiredSignature);
    }
    Ok(())
}

pub fn require_key(account: &AccountInfo, key: &Pubkey) -> Result<(), ProgramError> {
    if account.key != key {
        return Err(TandemError::InvalidAccount.into());
    }
    Ok(())
}

pub fn load_payment(account: &AccountInfo, program: &Pubkey) -> Result<Payment, ProgramError> {
    if account.owner != program {
        return Err(TandemError::InvalidAccount.into());
    }
    let payment = Payment::unpack(&account.try_borrow_data()?)?;
    let (key, bump) = Pubkey::find_program_address(
        &[PAYMENT_SEED, payment.sender.as_ref(), &payment.terms.nonce],
        program,
    );
    if key != *account.key || bump != payment.bump {
        return Err(TandemError::InvalidAccount.into());
    }
    Ok(payment)
}

pub fn verify_vault(
    account: &AccountInfo,
    payment_key: &Pubkey,
    bump: u8,
    program: &Pubkey,
) -> Result<(), ProgramError> {
    let (key, expected_bump) =
        Pubkey::find_program_address(&[VAULT_SEED, payment_key.as_ref()], program);
    if key != *account.key || bump != expected_bump {
        return Err(TandemError::InvalidAccount.into());
    }
    Ok(())
}

/// Allocate even if someone transferred lamports to the future PDA.
pub fn create_pda<'a>(
    payer: &AccountInfo<'a>,
    account: &AccountInfo<'a>,
    system: &AccountInfo<'a>,
    size: usize,
    owner: &Pubkey,
    seeds: &[&[u8]],
) -> Result<(), ProgramError> {
    require_key(system, &system_program::ID)?;
    if account.owner != &system_program::ID || !account.data_is_empty() {
        return Err(ProgramError::AccountAlreadyInitialized);
    }
    let top_up = Rent::get()?
        .minimum_balance(size)
        .max(1)
        .saturating_sub(account.lamports());
    if top_up > 0 {
        invoke_signed(
            &system_instruction::transfer(payer.key, account.key, top_up),
            &[payer.clone(), account.clone(), system.clone()],
            &[],
        )?;
    }
    invoke_signed(
        &system_instruction::allocate(account.key, size as u64),
        &[account.clone(), system.clone()],
        &[seeds],
    )?;
    invoke_signed(
        &system_instruction::assign(account.key, owner),
        &[account.clone(), system.clone()],
        &[seeds],
    )?;
    Ok(())
}
