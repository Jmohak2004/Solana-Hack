use crate::{
    accounts::{load_payment, require_key, require_signer, verify_vault},
    error::TandemError,
    instruction::Instruction,
    lifecycle::Outcome,
    state::PAYMENT_SEED,
    tokens,
};
use solana_program::{
    account_info::{next_account_info, AccountInfo},
    clock::Clock,
    msg,
    program_error::ProgramError,
    pubkey::Pubkey,
    sysvar::Sysvar,
};

pub fn process_action(
    program: &Pubkey,
    accounts: &[AccountInfo],
    action: Instruction,
) -> Result<(), ProgramError> {
    let iter = &mut accounts.iter();
    let actor = next_account_info(iter)?;
    let payment_info = next_account_info(iter)?;
    require_signer(actor)?;
    let mut payment = load_payment(payment_info, program)?;
    let outcome = payment.transition(&action, actor.key, Clock::get()?.unix_timestamp)?;
    if !matches!(outcome, Outcome::Accepted) {
        let vault = next_account_info(iter)?;
        let mint = next_account_info(iter)?;
        let destination = next_account_info(iter)?;
        let sender = next_account_info(iter)?;
        let token_program = next_account_info(iter)?;
        require_key(sender, &payment.sender)?;
        require_key(mint, &payment.mint)?;
        require_key(token_program, &spl_token::ID)?;
        verify_vault(vault, payment_info.key, payment.vault_bump, program)?;
        let mint_state = tokens::read_mint(mint)?;
        let vault_state = tokens::read_token(vault, mint.key, payment_info.key)?;
        let beneficiary = match outcome {
            Outcome::PayReceiver => &payment.receiver,
            _ => &payment.sender,
        };
        tokens::read_token(destination, mint.key, beneficiary)?;
        if vault_state.amount < payment.terms.amount {
            return Err(TandemError::InsufficientVaultBalance.into());
        }
        let bump = [payment.bump];
        let seeds: &[&[u8]] = &[
            PAYMENT_SEED,
            payment.sender.as_ref(),
            &payment.terms.nonce,
            &bump,
        ];
        // Sweep unsolicited token dust with the principal, so dust cannot prevent closing the vault.
        tokens::transfer(
            vault,
            destination,
            mint,
            payment_info,
            token_program,
            vault_state.amount,
            mint_state.decimals,
            &[seeds],
        )?;
        tokens::close_vault(vault, sender, payment_info, token_program, &[seeds])?;
    }
    payment.pack(&mut payment_info.try_borrow_mut_data()?)?;
    msg!("TANDEM {:?} {}", payment.status, payment_info.key);
    Ok(())
}
