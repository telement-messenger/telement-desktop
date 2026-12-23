# Everything that a release for Linux, Windows and the web is built with. The base is the one of dockerbuild/Dockerfile,
# whose glibc decides the oldest Linux that the app runs on.
FROM ghcr.io/pnpm/pnpm:12.26.0@sha256:a786cedd8eb12b4952d107fc1fd803b1f5dbd09bbe6b3ff324bdbabcb582e842 AS pnpm

FROM docker.io/library/rust:bookworm@sha256:49b7b30d7c9511319995d1d5f6ad7a1859588064d6d8cb67dac487c548d71d86
# The one that macos-build.sh pins
RUN test "$RUST_VERSION" = 1.100.1

COPY --from=pnpm /opt/pnpm /opt/pnpm
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm

COPY tools.sha256 /tmp/
RUN cd /tmp \
    && curl --proto '=https' -fsSLO https://nodejs.org/dist/v26.14.0/node-v26.14.0-linux-x64.tar.gz \
    && curl --proto '=https' -fsSLO https://ziglang.org/download/0.17.0/zig-x86_64-linux-0.17.0.tar.xz \
    && curl --proto '=https' -fsSLO https://github.com/rust-cross/cargo-zigbuild/releases/download/v0.25.1/cargo-zigbuild-x86_64-unknown-linux-musl.tar.xz \
    && sha256sum --check --strict tools.sha256 \
    && tar -xzf node-*.tar.gz -C /usr/local --strip-components=1 --exclude='*.md' --exclude=LICENSE \
    && mkdir /opt/zig && tar -xJf zig-*.tar.xz -C /opt/zig --strip-components=1 && ln -s /opt/zig/zig /usr/local/bin/zig \
    && mkdir zigbuild && tar -xJf cargo-zigbuild-*.tar.xz -C zigbuild \
    && find zigbuild -name cargo-zigbuild -type f -exec install -m 755 {} /usr/local/bin/ \; \
    && rm -r node-* zig-* cargo-zigbuild-* zigbuild tools.sha256

RUN rustup target add x86_64-unknown-linux-musl x86_64-pc-windows-gnu
COPY in-container.sh /
