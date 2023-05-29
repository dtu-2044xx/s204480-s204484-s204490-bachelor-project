# Note about rustc version

Rocket, the web framework we use, uses unstable rust code and therefore requires the `nightly` version of the rust compiler. This can be changed with `rustup override set nightly`. However it only changes it for this project, it is not a global settings change. To change it back use `rustup override set stable`.

# Starting the webserver

Since the webserver is only a concept it is not made for a production environment. It can only be run locally in development mode. This is done by running: `npm run dev`.
