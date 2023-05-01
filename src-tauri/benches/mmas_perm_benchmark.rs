use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
};

use bit_vec::BitVec;
use criterion::{black_box, criterion_group, criterion_main, Criterion};
use venom::{
    algorithms::{
        aco::mmas::computation_mmas_perm::ComputationMMASPerm, end_conditions::EndConditions,
    },
    computations::PermComputation,
};

fn mmas_run_benchmark(c: &mut Criterion) {
    let gen_data = black_box(Arc::new(Mutex::new(VecDeque::new())));
    let genes_data = black_box(Arc::new(Mutex::new(vec![])));
    let next = black_box(Arc::new(Mutex::new(0)));
    let stop = black_box(Arc::new(Mutex::new(false)));

    let mut bit_vec: BitVec = black_box(BitVec::from_elem(4, false));
    bit_vec.set(0, true);
    let end_conditions = black_box(EndConditions::new(bit_vec, 150, 0, 0, 0, true));
    let mut mmas: ComputationMMASPerm = black_box(ComputationMMASPerm::new(
        0.5,
        String::from("Star"),
        12,
        1.,
        1.,
        String::from("eil51.tsp"),
        end_conditions,
        true,
    ));

    let mut group = c.benchmark_group("t");
    group.sample_size(1000);
    group.bench_function("mmas run", |b| {
        b.iter(|| mmas.run(&gen_data, &genes_data, &next, &stop))
    });
    group.finish()
}

criterion_group!(benches, mmas_run_benchmark);
criterion_main!(benches);
