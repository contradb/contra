variable "name" {
  description = "Name of the Droplet and prefix for the other resources."
  type        = string
  default     = "contradb"
}

variable "domain_name" {
  description = "Domain whose DNS zone DigitalOcean hosts. It and its www point at the reserved IP."
  type        = string
  default     = "contradb.org"
}

variable "region" {
  description = "DigitalOcean region slug. The volume and reserved IP are bound to it."
  type        = string
  default     = "nyc3"
}

variable "size" {
  description = "Droplet size slug (s-1vcpu-1gb: Basic Regular, 1 vCPU, 1 GiB, 25 GiB disk). Can be changed later, with a power-off."
  type        = string
  default     = "s-1vcpu-1gb"
}

variable "image" {
  description = "OS image slug for a new Droplet. Ignored for an existing Droplet; see the lifecycle note in main.tf."
  type        = string
  default     = "ubuntu-26-04-x64"
}

variable "admin_user" {
  description = "Login created by cloud-init, with passwordless sudo. Root SSH login is disabled."
  type        = string
  default     = "contra"
}

variable "ssh_public_key_path" {
  description = "Public key authorized for admin_user. The private key is expected beside it, without the .pub."
  type        = string
  default     = "~/.ssh/contradb-digitalocean.pub"
}

variable "ssh_source_ips" {
  description = "IPv4 CIDRs allowed to reach port 22."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "volume_size_gb" {
  description = "Size of the Postgres data volume in GiB (1 to 16384). Can grow later, never shrink."
  type        = number
  default     = 2
}
