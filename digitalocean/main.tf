locals {
  tags           = [var.name]
  ssh_public_key = trimspace(file(pathexpand(var.ssh_public_key_path)))

  # Deliberately minimal: user_data can't be changed on an existing Droplet,
  # so everything else is done by the re-runnable configuration layer.
  user_data = "#cloud-config\n${yamlencode({
    users = [{
      name                = var.admin_user
      groups              = ["sudo"]
      shell               = "/bin/bash"
      sudo                = "ALL=(ALL) NOPASSWD:ALL"
      lock_passwd         = true
      ssh_authorized_keys = [local.ssh_public_key]
    }]
    disable_root = true
    ssh_pwauth   = false
  })}"
}

resource "digitalocean_ssh_key" "admin" {
  name       = var.name
  public_key = local.ssh_public_key
}

resource "digitalocean_droplet" "web" {
  name      = var.name
  size      = var.size
  image     = var.image
  region    = var.region
  ssh_keys  = [digitalocean_ssh_key.admin.fingerprint]
  user_data = local.user_data
  ipv6      = false
  tags      = local.tags

  # Resize only CPU and RAM. Growing the disk too would make the resize
  # permanent, since a disk can't shrink.
  resize_disk = false

  # Shut the OS down cleanly before deletion. This doesn't protect Postgres:
  # Terraform detaches the data volume first. See README.md.
  graceful_shutdown = true

  lifecycle {
    # Each of these would force a new Droplet. Replacing the Droplet is a
    # deliberate, documented procedure (terraform apply -replace=...), never a
    # side effect of editing cloud-init, keys or the image name.
    ignore_changes = [user_data, ssh_keys, image]
  }
}

# The site's address. It outlives any one Droplet and can be moved between
# running Droplets, so DNS never changes when the Droplet is replaced. Free
# while assigned. Outbound traffic still leaves from the Droplet's own address.
resource "digitalocean_reserved_ip" "web" {
  region = var.region

  lifecycle {
    prevent_destroy = true
  }
}

resource "digitalocean_reserved_ip_assignment" "web" {
  ip_address = digitalocean_reserved_ip.web.ip_address
  droplet_id = digitalocean_droplet.web.id
}

# Takes effect once the registrar delegates the domain to DigitalOcean's
# nameservers; see README.md.
resource "digitalocean_domain" "web" {
  name = var.domain_name
}

resource "digitalocean_record" "web" {
  for_each = toset(["@", "www"])

  domain = digitalocean_domain.web.id
  type   = "A"
  name   = each.key
  value  = digitalocean_reserved_ip.web.ip_address
  ttl    = 300
}

# Cloud firewalls deny whatever no rule allows, outbound included.
resource "digitalocean_firewall" "web" {
  name        = var.name
  droplet_ids = [digitalocean_droplet.web.id]

  inbound_rule {
    protocol         = "tcp"
    port_range       = "22"
    source_addresses = var.ssh_source_ips
  }

  inbound_rule {
    protocol         = "tcp"
    port_range       = "80"
    source_addresses = ["0.0.0.0/0"]
  }

  inbound_rule {
    protocol         = "tcp"
    port_range       = "443"
    source_addresses = ["0.0.0.0/0"]
  }

  inbound_rule {
    protocol         = "icmp"
    source_addresses = ["0.0.0.0/0"]
  }

  outbound_rule {
    protocol              = "tcp"
    port_range            = "1-65535"
    destination_addresses = ["0.0.0.0/0"]
  }

  outbound_rule {
    protocol              = "udp"
    port_range            = "1-65535"
    destination_addresses = ["0.0.0.0/0"]
  }

  outbound_rule {
    protocol              = "icmp"
    destination_addresses = ["0.0.0.0/0"]
  }
}

# Holds the Postgres data directory. DigitalOcean has no delete lock, so
# prevent_destroy is the only guard. Volume snapshots exist but are not a
# substitute for pg_dump copies kept off DigitalOcean.
resource "digitalocean_volume" "pgdata" {
  name                     = "${var.name}-pgdata"
  region                   = var.region
  size                     = var.volume_size_gb
  initial_filesystem_type  = "ext4"
  initial_filesystem_label = "pgdata"
  description              = "Postgres data directory for ${var.name}"
  tags                     = local.tags

  lifecycle {
    prevent_destroy = true
  }
}

# Mounting is the configuration layer's job, so Postgres can require the
# mount and never start on the root disk.
resource "digitalocean_volume_attachment" "pgdata" {
  volume_id  = digitalocean_volume.pgdata.id
  droplet_id = digitalocean_droplet.web.id
}
