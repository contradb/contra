# ContraDB on DigitalOcean

Terraform here *rents* the infrastructure for the Next.js app (`web/`): one
Droplet, a reserved IPv4 address, a DNS zone, a cloud firewall, an SSH key and
a block volume for the Postgres data. Configuring the Droplet (Node, nginx, TLS,
Postgres, systemd, deploys) is a separate, re-runnable layer, not done by
Terraform.

The old Rails/AWS setup in `../terraform/` is unrelated, and still serves
`contradb.com`. This one is a trial run on `contradb.org`.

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

Without `-backend-config`, `init` fails on a placeholder path rather than start
a second, empty state.

Moving to a remote backend later is `terraform init -migrate-state`.

## Use

```bash
terraform plan -out=the.tfplan
terraform apply the.tfplan
```

Defaults (region, size, image, volume size) are in `variables.tf`; override
them with `-var` or a `terraform.tfvars` file.

## DNS

At the domain's registrar, set the nameservers to `ns1.digitalocean.com`,
`ns2.digitalocean.com` and `ns3.digitalocean.com`. That replaces all of the
domain's existing DNS, so first add any other records it needs (such as MX for
email) to `main.tf`.

## What protects the data

- The volume and the reserved IP have Terraform `prevent_destroy`;
  `terraform destroy` fails on them until it is removed. DigitalOcean itself
  has no delete lock, so deleting them in the web console is not prevented.
- A volume attaches to one Droplet at a time. Keep `pg_dump` copies off
  DigitalOcean; volume snapshots are a convenience, not the backup.
- Changes to cloud-init, the SSH key or the image are ignored for an existing
  Droplet instead of replacing it. Replace the Droplet only deliberately: stop
  Postgres, unmount the volume, then run
  `terraform apply -replace=digitalocean_droplet.web`. Terraform detaches the
  volume before it shuts the Droplet down, so skipping those steps pulls the
  disk out from under a running database.
