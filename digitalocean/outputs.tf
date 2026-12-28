output "ip_address" {
  description = "The site's address (the reserved IP)."
  value       = digitalocean_reserved_ip.web.ip_address
}

output "ssh" {
  description = "How to log in."
  value       = "ssh -i ${trimsuffix(var.ssh_public_key_path, ".pub")} ${var.admin_user}@${digitalocean_reserved_ip.web.ip_address}"
}

output "pgdata_device" {
  description = "Stable device path of the Postgres volume on the Droplet."
  value       = "/dev/disk/by-id/scsi-0DO_Volume_${digitalocean_volume.pgdata.name}"
}
