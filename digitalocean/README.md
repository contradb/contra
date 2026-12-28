# ContraDB on DigitalOcean

Terraform here *rents* the infrastructure for the Next.js app (`web/`): one
Droplet, a reserved IPv4 address, a cloud firewall, an SSH key and a block
volume for the Postgres data. Configuring the Droplet (Node, nginx, TLS,
Postgres, systemd, deploys) is a separate, re-runnable layer, not done by
Terraform.

The old Rails/AWS setup in `../terraform/` is unrelated.

## Prerequisites

- `DIGITALOCEAN_TOKEN` exported in your shell (a read/write API token). Never
  commit it or put it in a `.tfvars` file.
- An SSH key pair; by default Terraform reads `~/.ssh/contradb-digitalocean.pub`:

  ```bash
  ssh-keygen -t ed25519 -f ~/.ssh/contradb-digitalocean
  ```

## State

State is local and kept out of git. Choose its location when you initialize,
and back that file up:

```bash
terraform init -backend-config=path=$HOME/priv/contradb/digitalocean.tfstate
```

Moving to a remote backend later is `terraform init -migrate-state`.

## Use

```bash
terraform plan -out=the.tfplan
terraform apply the.tfplan
```

Defaults (region, size, image, volume size) are in `variables.tf`; override
them with `-var` or a `terraform.tfvars` file.

## What protects the data

- The volume and the reserved IP have Terraform `prevent_destroy`;
  `terraform destroy` fails on them until it is removed. DigitalOcean itself
  has no delete lock, so deleting them in the web console is not prevented.
- A volume attaches to one Droplet at a time. Keep `pg_dump` copies off
  DigitalOcean; volume snapshots are a convenience, not the backup.
- Changes to cloud-init, the SSH key or the image are ignored for an existing
  Droplet instead of replacing it. Replace the Droplet only deliberately, with
  `terraform apply -replace=digitalocean_droplet.web`, and stop Postgres first.
