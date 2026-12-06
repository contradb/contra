# HOWTO install this repo's code on Amazon Web Services (AWS)

Because hosting ContraDB requires a lot of sub-programs, we use
programs called _Packer_ and _Terraform_ to rent the stuff we need in
a reliable way.

This document details how to go about standing up your own contradb,
accessible to the world. If you think this is complicated _now_,
buddy, you shoulda seen it _before!_

If you just need to do a minor code touch-up on an existing instance -
bypassing the probably headachuous downtimes of DNS reassignment -
have a look at [REDEPLOY.md](./REDEPLOY.md)

## Prerequisites:

- AWS account
- some budget - these servers aren't free
- a bash-like shell such as is easily found on Linux or Mac to execute some commands
- optional: control of a free domain name, like `contradb.com`.

## Keypair

Setup a public/private keypair in `~/.ssh/contradb-terraform` and `~/.ssh/contradb-terraform.pub`.

## AWS Environment Variables

Choose a region:

```
export AWS_DEFAULT_REGION=us-east-2
```

Choose an account you have control over, and figure out how to set these variables' values correctly:

```
export AWS_ACCESS_KEY_ID=...
export AWS_SECRET_ACCESS_KEY=...
export AWS_SESSION_TOKEN=... (sometimes, depending on your account setup)
```

## Install packer

See Hashicorp's packer page for instructions. This guide was written against Packer 1.6.6.

## Build a packer image

If you're an offical-pants admin, then you may be able to skip this
step, since you should have access to our prebuilt amis. Note that if
there've been a lot of OS or package changes since the last packer
build, it might save time to rebuild a new packer ami. Application code
is checked out at deploy time and assets are precompiled then, so a
routine code change does not need a new image.

```
cd contra/terraform
packer build ./packer.json.pkr.hcl
```

This'll take 20 minutes or so, and overwrite the file
`contra/terraform/packer-manifest.json`. Down below, terraform will
read the `ami` field from `packer-manifest.json`.

Hobbyists will not want to _merge_ changes to `packer-manifest.json`
to upstream in github. We're saving that file for the canonical
installation of contradb.com.

## Rails master key (SSM Parameter Store)

The Packer image no longer contains `config/master.key`. Terraform gives the
instance an IAM role that can read exactly one SSM parameter (default
`/contradb/production/rails_master_key`, override with
`-var=rails_master_key_ssm_parameter=...`), and provisioning fetches it into
`/home/ubuntu/rails-env.d/ssm-RAILS_MASTER_KEY` (mode 0640, owner
`ubuntu:rails`). Puma loads that file through `bin/with-provisioned-env`.

Before the first `terraform apply`, create the parameter as a `SecureString`.
Do not paste the key into a command line or terminal history:

```
aws ssm put-parameter \
  --name /contradb/production/rails_master_key \
  --type SecureString \
  --value "file://${HOME}/contra/config/master.key"
```

If the parameter does not exist the deployment fails before Rails starts.
The Packer build no longer precompiles assets (that step would need the key);
`provisioning/rails` precompiles them at deploy time, after fetching the key
from SSM.
To rotate the key:

1. Generate a new key and re-encrypt `config/credentials.yml.enc` with it
   (`bin/rails credentials:edit` with the old key, then re-create the file with
   the new key and the same contents). Rotate `secret_key_base` and the SMTP
   credentials at the same time; that invalidates existing sessions.
2. `aws ssm put-parameter --overwrite` the new value as above.
3. On the instance, re-run
   `sudo -u ubuntu -g rails /home/ubuntu/contra/terraform/provisioning/fetch-ssm-parameter /contradb/production/rails_master_key RAILS_MASTER_KEY`
   and `sudo systemctl restart puma`.

AMIs built before this change still contain the old key. Rebuild the AMI,
terminate instances launched from the old one, and rotate the key and
credentials rather than assuming the old image is safe. Terraform state and
Packer manifests must also be treated as sensitive.

## Database password and Terraform state

The production PostgreSQL password is generated on the instance by
`terraform/provisioning/database-password` (called from
`provisioning/rails`) and written to
`/home/ubuntu/rails-env.d/database-password` with mode 0640, owner
`ubuntu:rails`. `config/database.yml` reads it from
`CONTRADB_DATABASE_PASSWORD`, so the value is not stored in the repository, in
Terraform configuration, in `remote-exec` output, or in Terraform state.
Provisioning applies the password to the `contradbd` and `ubuntu` roles over
stdin; it is never a command-line argument, so it does not appear in the
process list.

To rotate the password on a running instance:

```
sudo /home/ubuntu/contra/terraform/provisioning/database-password --rotate
sudo systemctl restart puma
```

The script generates a new password, alters both roles, and replaces the env
file atomically. Any external client that used the old password must be
updated; Postgres is not exposed publicly.

On an instance built by the old provisioning script, `config/database.yml` was
edited in place with `sed`, so it is a locally modified tracked file. Before
deploying this change there, run `git checkout -- config/database.yml` on the
instance (the old value is no longer needed) and then let provisioning rotate
the password.

Terraform state still deserves protection: state written before this change
may contain the old generated password, and future resources may carry other
sensitive values. Keep the state bucket private, enable default SSE-KMS (or
SSE-S3) encryption and versioning, restrict `s3:GetObject`/`s3:PutObject` on
the bucket to the deploy role, and never commit `.tfstate` or plan files
(they are ignored). If an old state file is exposed, rotate the database
password (above) as well as the Rails master key.

## Decide if you want a domain name.

If you do want a domain name, you may need to buy one. Later you'll need some extra steps marked "DNS-only"

If you don't want a domain name, you'll access the program by raw ip
address or aws' patented even-harder-than-ip-addresses-to-remember
domain names.

## DNS-only: Configure TTL for testing

In [dns.tf](dns.tf) there's a ttl. Set it something short like 60 seconds while you're getting domains set up the first time.

## Install Terraform

These instructions were written with version 0.14.3.

## Terraform init

First:

```
cd contra/terraform
```

Then confirm you've set the AWS environment variables `AWS_ACCESS_KEY_ID` etc as instructed above. Then you've got to download plugins and figure out where to store terraform state, so...

Next we need to decide how Terraform will store its state. There are two main cases:

### if you're an official-pants admin wanting to change production...

do

```
terraform init -backend-config=production.tfbackend
```

The contents of `production.tfbackend` assume you're an official-pants admin, and have access to "our" production terraform state. So you could delete contradb with some poor decision making. Of course, if you don't have the AWS secrets, you're not going to be able to do that accidentally.

### If you wanna try it out in your own sandbox...

Say you've downloaded the code to try to run it, or you are trying to
set up a temporary 'staging' environment that can't hurt contradb.com:
you can store state on your local harddrive with:

```
rm s3-backend.tf
terraform init
```

## Terraform it up

```
terraform plan -var=domain_name=example.com -var='ssh_cidr_blocks=["203.0.113.10/32"]' -out=the.tfplan
terraform apply the.tfplan
```

Obviously replace `example.com` with your domain and the CIDR with the public
address of the machine you administer from. If you don't want a domain, omit
the `-var=domain_name=...` argument.

`ssh_cidr_blocks` is required and has no default. It must not contain
`0.0.0.0/0` or `::/0`. Pass `-var='ssh_cidr_blocks=[]'` to create no inbound
SSH rule at all and connect through AWS Systems Manager Session Manager
instead (the preferred option; see below).

Consider adding the flag `-var="environment_tag=production"` -- see the documentation for that variable for details.

Consider adding the flag `-var-file=staging.tfvars` if you want a 2nd environment on the same aws account.

For prod, Dave, the plan command you'll want is probably:

```
terraform plan -var=domain_name=contradb.com -var='ssh_cidr_blocks=["203.0.113.10/32"]' -var="environment_tag=production" -out=the.tfplan
```

When you run terraform apply, you'll get a bunch of outputs from
Terraform. Note them, you'll need them later.

## Connect to the server

The preferred way to reach the instance is AWS Systems Manager Session Manager,
which needs no inbound port. That requires the SSM Agent on the instance and an
instance profile granting it (for example) `AmazonSSMManagedInstanceCore`.
Start a session from the AWS console or with:

```
aws ssm start-session --target <instance-id>
```

If you passed `ssh_cidr_blocks=[]`, inbound SSH is disabled and Session Manager
is the only option.

For direct SSH, add your own address to `ssh_cidr_blocks` when planning and
connect with the keypair:

```
ssh -i ~/.ssh/contradb-terraform ubuntu@ec2-52-3-67-40.compute-1.amazonaws.com
```

Note that the keyname might be contradb-terraform-staging if you're using `staging.tfvars`

Where the placeholder `ec2-52-3-67-40.compute-1.amazonaws.com` is
replaced with the `domain` output from terraform. Accept the
unfamiliar fingerprint and _welcome to your sever!_ Type `exit` to
quit.

Do not open port 22 to `0.0.0.0/0`; the variable validation rejects it. If SSH
must be reachable from changing addresses, prefer Session Manager or a bastion
over a broad CIDR.

## No-DNS: Finish config

`~/contra/config/environments/production` needs

```
config.force_ssl = false
```

Find the line that sets it true and change it. Then run:

```
sudo systemctl restart puma
```

## DNS-only: Finish DNS

Go to your registrar and add the nameservers that Terraform told you about after the apply.

I'd test it with

```
nslookup contradb-example.com
```

If that doesn't work, then consider

```
nslookup contradb-example.com aws-ns1.amazon.com
```

Where `aws-ns1.amazon.com` is the first of the nameservers you got
back from the terraform output.

If that _still_ doesn't work, something's wrong with this terraform
code, because we hired `aws-ns1.amazon.com` to say the IP address of
our server, darn it!

If it did work, then maybe your local dns just hasn't refreshed it's
cache yet. Wait 20 minutes and try again.

Lastly, restore the TTL in [dns.tf](dns.tf) so it doesn't bust its own cache
every 60 seconds. How about 3600?

### Note to offical-pants admins:

The domain `contradb.com` is hosted by namecheap.com. Here is a handy link
to the [namecheap dashboard](https://ap.www.namecheap.com/dashboard).

## DNS-only: Install ssl certificate

Ssh in again. Maybe this time you can use:

```
ssh ubuntu@contradb-example.com /home/ubuntu/contra/terraform/provisioning/certbot.sh your.email@mail.com contradb-example.com
```

where:

- `contradb-example.com` gets replaced with your real domain
- `your.email@mail.com` gets replaced with the email of the person letsencrypt sends emergency email to (I use my best email address)

## Test

Visit the site and make sure it works.
