terraform {
  required_version = ">= 1.10"

  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.113"
    }
  }

  # State stays out of git. Pass its location at init time; see README.md.
  backend "local" {}
}
