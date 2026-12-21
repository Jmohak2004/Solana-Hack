use crate::error::TandemError;
use solana_program::{
    account_info::AccountInfo,
    program::{invoke, invoke_signed},
    program_error::ProgramError,
    program_pack::Pack,
    pubkey::Pubkey,
};
use spl_token::{
    instruction,
    state::{Account, Mint},
};

pub fn read_mint(info: &AccountInfo) -> Result<Mint, ProgramError> {
    if info.owner != &spl_token::ID {
        return Err(TandemError::InvalidTokenAccount.into());
    }
    Mint::unpack(&info.try_borrow_data()?)
}

pub fn read_token(
    info: &AccountInfo,
    mint: &Pubkey,
    owner: &Pubkey,
) -> Result<Account, ProgramError> {
    if info.owner != &spl_token::ID {
        return Err(TandemError::InvalidTokenAccount.into());
    }
    let account = Account::unpack(&info.try_borrow_data()?)?;
    if account.mint != *mint || account.owner != *owner || account.is_frozen() {
        return Err(TandemError::InvalidTokenAccount.into());
    }
    Ok(account)
}

pub fn initialize_vault<'a>(
    vault: &AccountInfo<'a>,
    mint: &AccountInfo<'a>,
    authority: &Pubkey,
    token_program: &AccountInfo<'a>,
) -> Result<(), ProgramError> {
    invoke(
        &instruction::initialize_account3(&spl_token::ID, vault.key, mint.key, authority)?,
        &[vault.clone(), mint.clone(), token_program.clone()],
    )
}

pub fn transfer<'a>(
    source: &AccountInfo<'a>,
    destination: &AccountInfo<'a>,
    mint: &AccountInfo<'a>,
    authority: &AccountInfo<'a>,
    token_program: &AccountInfo<'a>,
    amount: u64,
    decimals: u8,
    seeds: &[&[&[u8]]],
) -> Result<(), ProgramError> {
    if source.key == destination.key {
        return Err(TandemError::InvalidTokenAccount.into());
    }
    invoke_signed(
        &instruction::transfer_checked(
            &spl_token::ID,
            source.key,
            mint.key,
            destination.key,
            authority.key,
            &[],
            amount,
            decimals,
        )?,
        &[
            source.clone(),
            mint.clone(),
            destination.clone(),
            authority.clone(),
            token_program.clone(),
        ],
        seeds,
    )
}

pub fn close_vault<'a>(
    vault: &AccountInfo<'a>,
    sender: &AccountInfo<'a>,
    authority: &AccountInfo<'a>,
    token_program: &AccountInfo<'a>,
    seeds: &[&[&[u8]]],
) -> Result<(), ProgramError> {
    invoke_signed(
        &instruction::close_account(&spl_token::ID, vault.key, sender.key, authority.key, &[])?,
        &[
            vault.clone(),
            sender.clone(),
            authority.clone(),
            token_program.clone(),
        ],
        seeds,
    )
}
