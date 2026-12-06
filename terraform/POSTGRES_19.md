# PostgreSQL 19 upgrade

The Packer image now installs PostgreSQL 19 from PGDG. A new AMI only affects
new instances: an existing host keeps its 12/16 cluster, and a 19 server cannot
mount an older data directory. Use dump/restore for this database; `pg_upgrade`
is an alternative only after testing it on a copy.

## Before the window

1. Snapshot the EBS data volume and confirm the snapshot is usable.
2. Announce the maintenance window and stop the app:
   `sudo systemctl stop puma`.
3. Record the baseline:
   ```bash
   sudo -u postgres psql contraprod -c "select count(*) from dances;"
   sudo -u postgres psql contraprod -c "select count(*) from programs;"
   sudo -u postgres psql contraprod -c "select count(*) from users;"
   ```
4. Take a custom-format dump and a roles dump:
   ```bash
   sudo -u postgres pg_dump -Fc contraprod -f "/home/ubuntu/contraprod-$(date +%F).dump"
   sudo -u postgres pg_dumpall -r -f /home/ubuntu/roles.sql
   ```
5. Copy the dumps off the host. The dump is the rollback artifact if the
   snapshot is not enough.

## Restore on the 19 host

Start a new instance from the Ubuntu 24.04 AMI (the Packer script installs
PostgreSQL 19 and its cluster), or install `postgresql-19` on the current host.

```bash
pg_lsclusters                         # expect a 19/main cluster
sudo -u postgres psql -f /home/ubuntu/roles.sql
sudo -u postgres createdb -O contradbd contraprod
sudo -u postgres pg_restore --no-owner --role=contradbd \
  -d contraprod /home/ubuntu/contraprod-YYYY-MM-DD.dump
```

Then run the normal Rails setup and migrations:

```bash
cd /home/ubuntu/contra
sudo -g rails bin/with-provisioned-env bin/rails db:migrate
sudo -g rails bin/with-provisioned-env bin/rails runner \
  'puts ActiveRecord::Base.connection.select_value("show server_version")'
```

Grant the same privileges the Terraform user data grants:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO contradbd;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO contradbd;
```

Start Puma, run the smoke checklist, and watch `journalctl -u puma -f`.

## `pg_upgrade` alternative

Only after a snapshot and a rehearsal on a copy:

```bash
sudo -u postgres /usr/lib/postgresql/19/bin/pg_upgrade \
  --old-bindir /usr/lib/postgresql/16/bin \
  --new-bindir /usr/lib/postgresql/19/bin \
  --old-datadir /var/lib/postgresql/16/main \
  --new-datadir /var/lib/postgresql/19/main
```

Do not use `--link` without a verified snapshot; it makes rollback depend on the
snapshot. The dump/restore path is the recommended one for this database.

## Rollback

- Keep the old cluster and the EBS snapshot untouched for at least a week.
- If the restore fails, stop the 19 cluster, start the old cluster and Puma,
  and point the app back at the old port/socket. The application schema is
  unchanged by the server upgrade.
- The new AMI can be replaced with the previous AMI if the host itself is the
  problem.
