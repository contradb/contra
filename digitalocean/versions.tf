terraform {
  required_version = ">= 1.10"

  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.113"
    }
  }

  # State stays out of git. Pass its location at init time; see README.md.
  # This placeholder can't be written to, so forgetting is an error instead of
  # a second, empty state.
  backend "local" {
    path = "/dev/null/state-path-not-set-see-README"
  }
}
