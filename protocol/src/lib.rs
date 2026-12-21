#![allow(unexpected_cfgs)]

pub mod accounts;
pub mod actions;
pub mod error;
pub mod fund;
pub mod instruction;
pub mod lifecycle;
pub mod state;
pub mod terms;
pub mod tokens;

use instruction::Instruction;
use solana_program::{account_info::AccountInfo, entrypoint::ProgramResult, pubkey::Pubkey};

#[cfg(not(feature = "no-entrypoint"))]
solana_program::entrypoint!(process_instruction);

pub fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    data: &[u8],
) -> ProgramResult {
    match Instruction::unpack(data)? {
        Instruction::Fund(terms) => fund::fund(program_id, accounts, terms),
        action => actions::process_action(program_id, accounts, action),
    }
}
