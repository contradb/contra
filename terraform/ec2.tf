locals {
  database_archive_dir = null == var.database_archive_dir ? pathexpand("~/priv/contradb") : var.database_archive_dir
  tmp_database_paths   = fileset(local.database_archive_dir, "contradb-[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*.sql")
  database_path        = null != var.database_path ? var.database_path : "${local.database_archive_dir}/${element(sort(local.tmp_database_paths), length(local.tmp_database_paths) - 1)}"
  packer_manifest      = jsondecode(file("${path.module}/packer-manifest.json"))
  region_and_ami_id    = local.packer_manifest.builds[length(tolist(local.packer_manifest.builds)) - 1].artifact_id
  ami_id               = regex(":(.+)$", local.region_and_ami_id)[0]

  rails_master_key_parameter_name = "/${trimprefix(var.rails_master_key_ssm_parameter, "/")}"
}

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

resource "aws_instance" "server" {
  ami           = local.ami_id
  instance_type = "t2.micro"
  key_name      = aws_key_pair.contra_key.key_name
  vpc_security_group_ids = [
    aws_security_group.allow_ssh.id,
    aws_security_group.allow_web.id,
    aws_security_group.allow_outbound.id,
  ]
  subnet_id            = aws_subnet.web.id
  iam_instance_profile = aws_iam_instance_profile.server.name

  # Require IMDSv2 (no IMDSv1 fallback).
  metadata_options {
    http_endpoint = "enabled"
    http_tokens   = "required"
  }

  tags = {
    Name = "contradb"
  }

  # delete_on_termination = eventually false, but for now true is aok
}

data "template_file" "nginx_site_config_no_ssl" {
  template = file("${path.module}/nginx-no-ssl.tpl")
  vars = {
    domain_name       = null == var.domain_name ? "" : var.domain_name
    domain_name_regex = replace(null == var.domain_name ? "" : var.domain_name, ".", "\\.")
  }
}

data "template_file" "nginx_site_config_certbot" {
  template = file("${path.module}/nginx-certbot.tpl")
  vars = {
    domain_name       = null == var.domain_name ? "" : var.domain_name
    domain_name_regex = replace(null == var.domain_name ? "" : var.domain_name, ".", "\\.")
  }
}

resource "null_resource" "server" {
  triggers = {
    server = aws_instance.server.id
  }

  connection {
    type        = "ssh"
    user        = "ubuntu"
    private_key = file(var.ssh_private_key_path)
    host        = aws_eip.web_ip.public_dns
  }
  provisioner "file" {
    source      = local.database_path
    destination = "/home/ubuntu/db.sql"
  }
  provisioner "file" {
    destination = "/home/ubuntu/rails-env.d/contradb-domain"
    content     = "export CONTRADB_DOMAIN=$${CONTRADB_DOMAIN:-${null == var.domain_name ? "`curl --max-time 5 --silent http://169.254.169.254/latest/meta-data/public-hostname`" : var.domain_name}}"
  }
  provisioner "file" {
    content     = data.template_file.nginx_site_config_no_ssl.rendered
    destination = "/home/ubuntu/etc-nginx-sites-avaiable-contradb-no-ssl"
  }
  provisioner "file" {
    content     = data.template_file.nginx_site_config_certbot.rendered
    destination = "/home/ubuntu/etc-nginx-sites-avaiable-contradb-certbot"
  }
  provisioner "remote-exec" {
    inline = [
      "sudo rm /etc/nginx/sites-enabled/default",
      "sudo cp /home/ubuntu/etc-nginx-sites-avaiable-contradb-no-ssl /etc/nginx/sites-available/contradb-no-ssl",
      "sudo cp /home/ubuntu/etc-nginx-sites-avaiable-contradb-certbot /etc/nginx/sites-available/contradb-certbot",
      "sudo ln -s /etc/nginx/sites-available/contradb-no-ssl /etc/nginx/sites-enabled/contradb",
      "sudo systemctl reload nginx",
      "umask 022 && cd /home/ubuntu/contra && git fetch && git checkout ${var.branch} && git pull --no-edit",
      "sudo -u ubuntu -g rails /home/ubuntu/contra/terraform/provisioning/fetch-ssm-parameter '${local.rails_master_key_parameter_name}' RAILS_MASTER_KEY",
      "sudo -g rails /home/ubuntu/contra/terraform/provisioning/rails",
      "sudo -u postgres psql contraprod -c 'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO contradbd; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO contradbd;'",
      "sudo install --mode 644 /home/ubuntu/contra/terraform/puma.service /etc/systemd/system/puma.service",
      "sudo systemctl enable puma",
      "sudo systemctl start puma",
    ]
  }
}

resource "aws_key_pair" "contra_key" {
  key_name   = var.ssh_public_key_title
  public_key = file(var.ssh_public_key_path)
  tags = {
    Name = "contradb"
  }
}

resource "aws_security_group" "allow_ssh" {
  name        = "allow_ssh"
  description = "Allow ssh inbound traffic from administrator CIDRs"
  vpc_id      = aws_vpc.contra_vpc.id

  # No rule at all when ssh_cidr_blocks is empty: that is the recommended
  # SSM Session Manager-only configuration.
  dynamic "ingress" {
    for_each = length(var.ssh_cidr_blocks) > 0 ? [1] : []
    content {
      description = "ssh"
      from_port   = 22
      to_port     = 22
      protocol    = "tcp"
      cidr_blocks = var.ssh_cidr_blocks
    }
  }

  tags = {
    Name = "contradb"
  }
}

resource "aws_security_group" "allow_web" {
  name        = "allow_web"
  description = "Allow web inbound traffic"
  vpc_id      = aws_vpc.contra_vpc.id

  ingress {
    description = "http"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "https"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "contradb"
  }
}

resource "aws_security_group" "allow_outbound" {
  name        = "allow_outbound"
  description = "Allow all outbound traffic"
  vpc_id      = aws_vpc.contra_vpc.id

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "contradb"
  }
}

resource "aws_iam_role" "server" {
  name = "contradb-server-${var.environment_tag}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = {
        Service = "ec2.amazonaws.com"
      }
      Action = "sts:AssumeRole"
    }]
  })

  tags = {
    Name = "contradb"
  }
}

resource "aws_iam_role_policy" "read_rails_master_key" {
  name = "read-rails-master-key"
  role = aws_iam_role.server.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "ssm:GetParameter",
      ]
      Resource = "arn:aws:ssm:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:parameter/${trimprefix(local.rails_master_key_parameter_name, "/")}"
    }]
  })
}

resource "aws_iam_instance_profile" "server" {
  name = "contradb-server-${var.environment_tag}"
  role = aws_iam_role.server.name

  tags = {
    Name = "contradb"
  }
}
