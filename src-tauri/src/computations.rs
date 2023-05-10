use std::sync::{Arc, Mutex};

use crate::{
    algorithms::{
        aco::mmas::{computation_mmas_bits::MMASBitsSetup, computation_mmas_perm::MMASPermSetup},
        ea::{computation_ea_bits::EABitsSetup, computation_ea_perm::EAPermSetup},
        sa::{computation_sa_bits::SABitsSetup, computation_sa_perm::SAPermSetup},
    },
    frontend_data::{BitGenData, BitMultiData, PermState},
};

pub trait PermComputation {
    fn run(&mut self, state: &PermState);
}

pub trait BitComputation {
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<Vec<BitGenData>>>,
        bitstr_size_front: &Arc<Mutex<usize>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
        multi: &Arc<Mutex<BitMultiData>>,
    );
}

pub enum BitsSetupEnum {
    EABitsSetup(EABitsSetup),
    MMASBitsSetup(MMASBitsSetup),
    SABitsSetup(SABitsSetup),
}

pub trait BitsSetup {
    fn get_amount_of_runs(self) -> usize;

    fn get_setup_obj(self) -> BitsSetupEnum;
}

pub enum PermSetupEnum {
    EAPermSetup(EAPermSetup),
    MMASPermSetup(MMASPermSetup),
    SAPermSetup(SAPermSetup),
}

pub trait PermSetup {
    fn get_setup_obj(self) -> PermSetupEnum;

    fn get_amount_of_runs(self) -> usize;
}
