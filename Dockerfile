# Development-server image for ContraDB.
#
# The app is pinned to Ruby 2.6.6 (Rails 5.2) and Node 26 LTS (esbuild), so
# this image follows README.md and .tool-versions. Ruby 2.6.6 and the pinned
# pg 0.18 / mini_racer 0.2 gems need a Debian 10 (buster) era toolchain, hence
# the old base image.
FROM ruby:2.6.6-buster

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

# Matches BUNDLED WITH in Gemfile.lock.
RUN gem install bundler -v 2.4.22 --no-document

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
RUN mkdir -p tmp log storage public/packs \
 && yarn install --frozen-lockfile --check-files \
 && yarn cache clean

# Compile the Webpacker pack once; otherwise the first request would trigger a
# slow on-demand webpack build inside the running container.
RUN bin/webpack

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
