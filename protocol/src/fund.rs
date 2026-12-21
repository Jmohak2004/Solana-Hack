use crate::{
    accounts::{create_pda, require_key, require_signer},
    state::{Payment, Status, PAYMENT_SEED, PAYMENT_SIZE, VAULT_SEED},
    terms::Terms,
    tokens,
};
use solana_program::{
    account_info::{next_account_info, AccountInfo},
    clock::Clock,
    msg,
    program_error::ProgramError,
    program_pack::Pack,
    pubkey::Pubkey,
    sysvar::Sysvar,
};

pub fn fund(program: &Pubkey, accounts: &[AccountInfo], terms: Terms) -> Result<(), ProgramError> {
    let iter = &mut accounts.iter();
    let sender = next_account_info(iter)?;
    let receiver = next_account_info(iter)?;
    let payment_info = next_account_info(iter)?;
    let vault = next_account_info(iter)?;
    let mint = next_account_info(iter)?;
    let source = next_account_info(iter)?;
    let token_program = next_account_info(iter)?;
    let system = next_account_info(iter)?;
    require_signer(sender)?;
    require_key(token_program, &spl_token::ID)?;
    let now = Clock::get()?.unix_timestamp;
    terms.validate(now, sender.key, receiver.key)?;
    let mint_state = tokens::read_mint(mint)?;
    tokens::read_token(source, mint.key, sender.key)?;
    let (payment_key, bump) =
        Pubkey::find_program_address(&[PAYMENT_SEED, sender.key.as_ref(), &terms.nonce], program);
    let (vault_key, vault_bump) =
        Pubkey::find_program_address(&[VAULT_SEED, payment_key.as_ref()], program);
    require_key(payment_info, &payment_key)?;
    require_key(vault, &vault_key)?;
    let payment_seeds: &[&[u8]] = &[PAYMENT_SEED, sender.key.as_ref(), &terms.nonce, &[bump]];
    let vault_seeds: &[&[u8]] = &[VAULT_SEED, payment_key.as_ref(), &[vault_bump]];
    create_pda(
        sender,
        payment_info,
        system,
        PAYMENT_SIZE,
        program,
        payment_seeds,
    )?;
    create_pda(
        sender,
        vault,
        system,
        spl_token::state::Account::LEN,
        &spl_token::ID,
        vault_seeds,
    )?;
    tokens::initialize_vault(vault, mint, &payment_key, token_program)?;
    tokens::transfer(
        source,
        vault,
        mint,
        sender,
        token_program,
        terms.amount,
        mint_state.decimals,
        &[],
    )?;
    let state = Payment {
        bump,
        vault_bump,
        status: Status::Funded,
        sender: *sender.key,
        receiver: *receiver.key,
        mint: *mint.key,
        terms,
        created_at: now,
        accepted_at: 0,
        unlock_at: 0,
        finalized_at: 0,
    };
    state.pack(&mut payment_info.try_borrow_mut_data()?)?;
    msg!("TANDEM funded {}", payment_key);
    Ok(())
}
