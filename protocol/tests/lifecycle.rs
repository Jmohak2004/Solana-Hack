use solana_program::{program_error::ProgramError, pubkey::Pubkey};
use tandem_protocol::{
    error::TandemError,
    instruction::Instruction,
    lifecycle::Outcome,
    state::{Payment, Status, PAYMENT_SIZE},
    terms::Terms,
};

fn funded() -> Payment {
    Payment {
        bump: 255,
        vault_bump: 254,
        status: Status::Funded,
        sender: Pubkey::new_unique(),
        receiver: Pubkey::new_unique(),
        mint: Pubkey::new_unique(),
        terms: Terms {
            nonce: [7; 16],
            evidence: [9; 32],
            amount: 1_000_000,
            accept_deadline: 500,
            review_seconds: 50,
        },
        created_at: 100,
        accepted_at: 0,
        unlock_at: 0,
        finalized_at: 0,
    }
}

fn assert_error(result: Result<Outcome, ProgramError>, expected: TandemError) {
    assert!(matches!(result, Err(error) if error == ProgramError::from(expected)));
}

#[test]
fn receipt_layout_round_trips_and_rejects_invalid_bytes() {
    let payment = funded();
    let mut bytes = [0; PAYMENT_SIZE];
    payment.pack(&mut bytes).unwrap();
    assert_eq!(&bytes[..8], b"TANDEM01");
    assert_eq!(
        u64::from_le_bytes(bytes[156..164].try_into().unwrap()),
        1_000_000
    );
    assert_eq!(Payment::unpack(&bytes).unwrap(), payment);
    assert!(Payment::unpack(&bytes[..50]).is_err());
    bytes[10] = 0;
    assert!(Payment::unpack(&bytes).is_err());
}

#[test]
fn review_cutoff_is_exclusive_for_cancellation_and_inclusive_for_settlement() {
    let mut payment = funded();
    let (sender, receiver, outsider) = (payment.sender, payment.receiver, Pubkey::new_unique());
    assert_error(
        payment.transition(&Instruction::Accept, &outsider, 200),
        TandemError::Unauthorized,
    );
    assert!(matches!(
        payment.transition(&Instruction::Accept, &receiver, 200),
        Ok(Outcome::Accepted)
    ));
    assert_eq!(payment.unlock_at, 250);
    assert_error(
        payment.transition(&Instruction::Settle, &outsider, 249),
        TandemError::ReviewActive,
    );
    assert_error(
        payment.transition(&Instruction::Cancel, &sender, 250),
        TandemError::DeadlinePassed,
    );
    assert!(matches!(
        payment.transition(&Instruction::Settle, &outsider, 250),
        Ok(Outcome::PayReceiver)
    ));
    assert_eq!(payment.status, Status::Settled);
    assert_eq!(payment.finalized_at, 250);
    assert_error(
        payment.transition(&Instruction::Settle, &outsider, 251),
        TandemError::InvalidState,
    );
}

#[test]
fn expiration_refunds_only_unaccepted_payment() {
    let mut payment = funded();
    let receiver = payment.receiver;
    let outsider = Pubkey::new_unique();
    assert_error(
        payment.transition(&Instruction::RefundExpired, &outsider, 499),
        TandemError::DeadlineNotReached,
    );
    assert_error(
        payment.transition(&Instruction::Accept, &receiver, 500),
        TandemError::DeadlinePassed,
    );
    assert!(matches!(
        payment.transition(&Instruction::RefundExpired, &outsider, 500),
        Ok(Outcome::RefundSender)
    ));
    assert_eq!(payment.status, Status::Expired);
    assert_eq!(payment.finalized_at, 500);
}

#[test]
fn early_release_requires_sender_and_accepted_state() {
    let mut payment = funded();
    let (sender, receiver) = (payment.sender, payment.receiver);
    assert_error(
        payment.transition(&Instruction::Release, &sender, 120),
        TandemError::InvalidState,
    );
    payment
        .transition(&Instruction::Accept, &receiver, 120)
        .unwrap();
    assert_error(
        payment.transition(&Instruction::Release, &receiver, 121),
        TandemError::Unauthorized,
    );
    assert!(matches!(
        payment.transition(&Instruction::Release, &sender, 121),
        Ok(Outcome::PayReceiver)
    ));
}

#[test]
fn deadline_and_terms_validation_prevent_invalid_funding() {
    let payment = funded();
    assert!(payment
        .terms
        .validate(100, &payment.sender, &payment.receiver)
        .is_ok());
    assert!(payment
        .terms
        .validate(500, &payment.sender, &payment.receiver)
        .is_err());
    assert!(payment
        .terms
        .validate(100, &payment.sender, &payment.sender)
        .is_err());
    let mut terms = payment.terms.clone();
    terms.amount = 0;
    assert!(terms
        .validate(100, &payment.sender, &payment.receiver)
        .is_err());
    terms.amount = 1;
    terms.review_seconds = i64::MAX;
    assert!(terms
        .validate(100, &payment.sender, &payment.receiver)
        .is_err());
}

#[test]
fn instruction_parser_rejects_trailing_and_truncated_bytes() {
    assert!(Instruction::unpack(&[]).is_err());
    assert!(Instruction::unpack(&[0, 1]).is_err());
    assert!(Instruction::unpack(&[1, 0]).is_err());
    assert_eq!(Instruction::unpack(&[1]).unwrap(), Instruction::Accept);
    assert_eq!(
        Instruction::unpack(&[6]).unwrap(),
        Instruction::RefundExpired
    );
    assert!(Instruction::unpack(&[7]).is_err());
}
