# Development-server image for ContraDB.
#
# The app is pinned to Ruby 4.0 and Node 26 LTS (esbuild), so this image
# follows README.md and .tool-versions. Debian 13 (trixie) is the base whose
# glibc (2.41) can load libv8-node's prebuilt V8: the 24.12 binaries reference
# __isoc23_strtoll, which glibc 2.36 (bookworm) does not export. Every other
# native gem here (pg 1.6, ffi 1.17, redcarpet) builds on it, and
# the ruby image already carries libpq headers for pg. Ruby 4.0 drops several
# gems from its default set (ostruct, observer, csv, mutex_m, ...), so under
# bundler a require of one that is missing from Gemfile.lock is a hard
# LoadError; anything the app genuinely needs must be declared in the Gemfile.
FROM ruby:4.0-trixie

ENV LANG=C.UTF-8 \
    RAILS_ENV=development \
    NODE_ENV=development \
    NODE_VERSION=26.14.0 \
    YARN_VERSION=1.22.22 \
    BUNDLE_JOBS=4 \
    BUNDLE_RETRY=3 \
    CONTRADB_DATABASE_HOST=db

# Node 26 LTS + Yarn 1. esbuild and @swc/core need a modern Node (>= 18); the
# old 14.15.3 pin was for Webpacker 4, whose webpack build cannot run past
# Node 16 anyway. .nvmrc and CI pin the same version.
RUN curl -fsSLo /tmp/node.tar.xz "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
 && tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1 \
 && rm /tmp/node.tar.xz \
 && npm install -g "yarn@${YARN_VERSION}" \
 && node --version \
 && yarn --version \
 && rm -rf /root/.npm

WORKDIR /app

# Matches BUNDLED WITH in Gemfile.lock (4.0.20); ruby:4.0-trixie ships that
# bundler as a default gem, so there is nothing to install. 3.4.13's own bundler
# is 2.6.x, which reads a 4.0 lockfile fine, so the CI matrix needs no pin.
RUN bundle --version

# Gems first so code edits don't invalidate the bundle layer. The image's
# umask installs gem files as 0640 root:root; the unprivileged runtime user
# must still be able to read them.
COPY Gemfile Gemfile.lock ./
RUN bundle install \
 && rm -rf /usr/local/bundle/cache/*.gem
RUN chmod -R a+rX /usr/local/bundle

COPY . .

# Git on Windows checks scripts out with CRLF, which breaks shebangs inside the
# Linux container ("/usr/bin/env: 'ruby\r'"). Normalize only the image copy.
RUN sed -i 's/\r$//' bin/*

# Rails needs tmp/ (bootsnap cache, dev secret) and log/ to exist at boot.
RUN mkdir -p tmp log storage \
 && yarn install --frozen-lockfile --check-files \
 && yarn build \
 && yarn cache clean

# `yarn build` above writes the esbuild bundles into app/assets/builds; the
# stylesheet is the tracked frozen layer, and there is no on-demand build at
# request time.

RUN useradd --create-home --uid 1000 contra \
 && chown -R contra:contra /app

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint

USER contra

EXPOSE 3000

# Invoke bash explicitly so the entrypoint still runs if the file ever picks up
# Windows CRLF line endings from git.
ENTRYPOINT ["/bin/bash", "/usr/local/bin/docker-entrypoint"]
CMD ["bin/rails", "server", "-b", "0.0.0.0", "-p", "3000"]
