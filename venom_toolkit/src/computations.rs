use std::sync::{Arc, Mutex};

use tauri::Window;

use crate::{
    algorithms::{
        aco::mmas::{computation_mmas_bits::MMASBitsSetup, computation_mmas_perm::MMASPermSetup},
        ea::{computation_ea_bits::EABitsSetup, computation_ea_perm::EAPermSetup},
        sa::{computation_sa_bits::SABitsSetup, computation_sa_perm::SAPermSetup},
    },
    communication::{BitState, PermState},
};

pub trait PermComputation {
    fn run(&mut self, state: &PermState, window: &Arc<Mutex<Window>>);
}

pub trait BitComputation {
    fn run(&mut self, state: &BitState, window: &Arc<Mutex<Window>>);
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
