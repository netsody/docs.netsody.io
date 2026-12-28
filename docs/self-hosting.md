---
title: Self-Hosting
description: Run the Netsody controller, dashboard, super peer, and supporting services on your own infrastructure.
pagination_prev: null
pagination_next: null
---

# Self-Host Netsody

This guide describes how to run a self-hosted Netsody controller and one
Netsody Super Peer with the root `docker-compose.yml`.

The stack includes the controller's embedded login IdP, Dex. Local accounts and
controller administration stay in the stack; no separate identity provider is
required. An external OIDC provider remains available by configuration and is
described in [External OIDC provider](#external-oidc-provider).

## Download the Docker Compose file and environment example

Download the current self-hosting files into a dedicated directory:

- [Download `docker-compose.yml`](/downloads/docker-compose.yml)
- [Download `.env.example`](/downloads/.env.example)

From a server shell, fetch both files with:

```bash
mkdir netsody-selfhost && cd netsody-selfhost
curl -fsSLO https://docs.netsody.io/downloads/docker-compose.yml
curl -fsSLo .env.example https://docs.netsody.io/downloads/.env.example
```

Place the files in a dedicated directory and run the commands below in that
directory. The examples assume `docker-compose.yml` and `.env` are in the same
directory.

## Architecture

The Compose stack starts these services:

- `traefik`: public edge proxy on TCP 80 and 443, plus UDP 443.
- `netsody-dashboard`: browser frontend for the controller API.
- `netsody-controller`: controller API, built from the published controller image.
- `netsody-controller-db`: PostgreSQL database for the controller.
- `netsody-controller-minio`: local S3-compatible object storage.
- `netsody-sp`: Super Peer.
- `netsody-sp-certbot`: obtains and renews the Super Peer certificate.
- `idp-config`: copies the Dex configuration template and web theme from the controller image into a volume.
- `idp-certs`: generates the mutual-TLS certificates for Dex and the controller.
- `dex`: the embedded login IdP under `/idp` on the controller domain.

The controller services use the `netsody-controller` Docker network. The Super
Peer and Certbot use the `netsody-sp` Docker network. The Super Peer is not
attached to the controller network.

Traefik terminates TLS for the controller domain. The dashboard is served from
the controller domain root. Controller API, OpenAPI, Swagger UI, and the
embedded IdP under `/idp` are routed to `netsody-controller` or `dex`. For the
Super Peer domain, Traefik passes TCP 443 through to `netsody-sp`, forwards UDP
443 to `netsody-sp`, and forwards HTTP port 80 to `netsody-sp-certbot` for the
ACME HTTP-01 challenge. Traefik limits POST requests to
`/idp/auth/{connector}/login` and `/idp/mfa` to five per minute with burst ten
per client address. If you put your own reverse proxy in front instead of using
this Traefik, configure the same limit for these two POST paths there; Dex has
no rate limit of its own.

## Requirements

- Docker with Docker Compose v2.
- Registry credentials for `registry.netsody.io`, where the controller image is
  published. Request access through the Netsody support contact options
  (`https://docs.netsody.io/help/troubleshooting#support`, email
  `info@netsody.io`), then sign in on the host before the first Compose command:

  ```sh
  docker login registry.netsody.io
  ```

  Without the login, pulling the controller image fails with `unauthorized`.
- Public DNS records for the deployment domains:
  - `NETSODY_CONTROLLER_DOMAIN` points to this host.
  - `NETSODY_SP_DOMAIN` points to this host.
- Public IP address or addresses for `NETSODY_SP_PROXY_PUBLIC_ADDRESSES`;
  use addresses that agents can reach on this host.
- Public inbound firewall rules:
  - TCP 80 for Super Peer ACME HTTP-01 challenges, HTTP redirects, and Traefik ACME.
  - TCP 443 for controller TLS, Traefik ACME TLS-ALPN, and Super Peer TLS traffic.
  - UDP 443 for Super Peer QUIC traffic.
  - UDP `NETSODY_SP_PROXY_PORT_RANGE` for Super Peer MASQUE relay fallback.

## Configuration

Create the root `.env` file, generate the deployment secrets, and fill in all
required values before the first Compose command. Compose validates the whole
file even when it starts only one service.

```sh
cp .env.example .env
openssl rand -hex 24
openssl rand -hex 16
openssl rand -hex 32
openssl rand -hex 32
```

Use the four hexadecimal outputs in order for `POSTGRES_PASSWORD`,
`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and `NETSODY_SP_PROMETHEUS_TOKEN`.
Edit `.env` and set at least these values:

```dotenv
NETSODY_CONTROLLER_DOMAIN=controller.example.com
NETSODY_SP_DOMAIN=sp.example.com
NETSODY_SP_PROXY_PUBLIC_ADDRESSES=203.0.113.10
NETSODY_SP_PROXY_PORT_RANGE=49152-49407
TRAEFIK_ACME_EMAIL=admin@example.com
POSTGRES_PASSWORD=<output-of-openssl-rand-hex-24>
S3_ACCESS_KEY_ID=<output-of-openssl-rand-hex-16>
S3_SECRET_ACCESS_KEY=<output-of-openssl-rand-hex-32>
NETSODY_SP_PROMETHEUS_TOKEN=<output-of-openssl-rand-hex-32>
CONTROLLER_SECRET_PATH=/app/data/controller_secret
AUDIT_EXPORT_S3_BUCKET=netsody-audit-exports
MAIL_LINK_BASE_URL=https://controller.example.com
EMBEDDED_IDP_EXTRA_REDIRECT_URIS=https://controller.example.com/callback
NETSODY_DASHBOARD_API_BASE_URL=https://controller.example.com/api
NETSODY_DASHBOARD_OIDC_AUTHORITY=https://controller.example.com/idp
NETSODY_DASHBOARD_OIDC_EXTRA_ORIGINS=
NETSODY_DASHBOARD_OIDC_CLIENT_ID=netsody-dashboard
NETSODY_DASHBOARD_OIDC_SCOPE="openid profile email"
NETSODY_DASHBOARD_DEVICE_AUTHORIZATION_URL=https://controller.example.com/idp/device
NETSODY_DASHBOARD_AGENT_CONTROLLER_URL=https://controller.example.com/api
NETSODY_DASHBOARD_AGENT_AUTH_URL=https://controller.example.com/idp
NETSODY_DASHBOARD_AGENT_AUTH_CLIENT_ID=netsody-agent
```

The embedded IdP settings are already set to their standard values in
`.env.example`: `EMBEDDED_IDP_ENABLED=true`, `DEX_ENABLE_PASSWORD_DB=true`,
`OAUTH_CLIENT_ID=netsody-dashboard`, `OAUTH_AUDIENCE=netsody-dashboard`,
`OAUTH_AGENT_AUDIENCE=netsody-agent`, and the `OAUTH_PATH` and
`OAUTH_AGENT_PATH` discovery URLs on the controller domain. `MAIL_LINK_BASE_URL`
must be the dashboard origin so that the bootstrap invitation link printed by
the controller points at the right host.

Keep `CONTROLLER_SECRET_PATH` inside the persistent `/app/data` volume,
`/app/data/controller_secret`, so recreating the controller container keeps the
application secret and everything derived from it. `AUDIT_EXPORT_S3_BUCKET` must
differ from `S3_BUCKET`. Before using the stack for real users, replace the
example domains, public IP address, and secrets in `.env` with
deployment-specific values.

Set `NETSODY_SP_PROXY_PUBLIC_ADDRESSES` to one or more comma-separated public IP
addresses for this host, for example `203.0.113.10` or
`203.0.113.10,2001:db8::10`. Agents use these addresses with
`NETSODY_SP_PROXY_PORT_RANGE` for MASQUE relay fallback, so the same UDP range
must be open in the host firewall.

`NETSODY_SP_PROXY_PUBLIC_ADDRESS_FORMAT` decides how those addresses are written
into the `proxy-public-address` response header. Leave it unset unless you have a
reason not to. The default, `auto`, answers each client the way it can read: the
bare `203.0.113.10:49152` form for Netsody agents older than 1.0.0-rc.3, which
parse the header by hand and refuse a tunnel they cannot read, and the quoted
Structured Fields form that draft-ietf-masque-connect-udp-listen §6 defines for
everything else. `legacy` and `sf` force one of the two for every client; once no
agent older than 1.0.0-rc.3 remains, `sf` is the conformant choice. `unquoted` and
`quoted` are accepted as older spellings of `legacy` and `sf`.

That set belongs to the Super Peer and not to MASQUE in general. The standalone
`masque-server` binary has the same setting as `--proxy-public-address-format`,
and it accepts `sf` and `legacy` only, defaulting to `sf`: it has no Netsody
release history to be compatible with, so it has neither an `auto` to choose
between them nor the two older aliases. Do not copy a value from one surface to
the other without checking it is accepted there.

A Super Peer refuses the targets no peer can legitimately name before any list
is read: with the default baseline, `NETSODY_SP_TARGET_BASELINE` unset or
`exclude-vulnerable`, that is loopback, link-local (which covers the cloud
metadata address), multicast, the private and the reserved ranges. Without
that baseline a Super Peer is an open relay into whatever its host can route
to, including its own loopback services. A peer relayed to on a private
network needs its range named in `NETSODY_SP_ALLOWED_TARGETS`, for example
`NETSODY_SP_ALLOWED_TARGETS=10.0.0.0/8`; `NETSODY_SP_TARGET_BASELINE=open`
restores the old behaviour of relaying to whatever a peer names. Where you run
more than one Super Peer, set `NETSODY_SP_DENIED_TARGETS` on each of them to
the public addresses of the others, for example
`NETSODY_SP_DENIED_TARGETS=203.0.113.11,203.0.113.12`. A peer that names a
second relay as its target would otherwise be relayed through two of them and
pay for the hop twice. The entry is an address rather than a port, because
relay ports are handed out from `NETSODY_SP_PROXY_PORT_RANGE` and
are not fixed. Entries in both lists share the same spelling; the longest
matching prefix decides and a deny wins a tie.

Name the *other* Super Peers there, never this one. A Super Peer also relays
between two of its own peers, handing a payload from one tunnel to the other
without a socket in between, and that is the only route two peers have when
their firewalls let them reach the Super Peer but forbid UDP to its relay ports,
which is a common corporate configuration. Targets are matched before that
decision is taken, so a Super Peer that names its own address among the ones it
refuses turns this off for its own peers.

The controller writes a Super Peer list into every network configuration it
serves, and agents connect to the Super Peers of the networks they are members
of. This stack passes it as the controller's `SUPER_PEERS` variable, defaulting
to this stack's own Super Peer derived from
`NETSODY_SP_DOMAIN`. Set `SUPER_PEERS` to override it, for example to
run more than one Super Peer:

```dotenv
SUPER_PEERS=https://sp1.example.com,https://sp2.example.com
```

Entries may be separated by commas or whitespace and must be plain `https` URLs
with no path and no credentials. A value that cannot be parsed aborts controller
startup rather than falling back to a default, because that fallback would be
the Netsody-hosted Super Peers, which a self-hosted deployment usually cannot
reach and did not ask for.

A network configuration that names no `super_peers` has no relay and cannot
establish new peer connections: its nodes connect to no Super Peer for it, and
a network with more than one member reports a configuration error in its status.
The controller renders the key into every node document, so this only affects
hand-written or exported network files and a controller that does not render it.

Set this before upgrading agents. An agent has no local Super Peer configuration
to fall back on, so whatever the controller serves at the moment it is upgraded
is what it uses. Agents older than this release ignore the list and keep using
whatever `netsody login --super-peer` configured on them.

The Super Peer Prometheus listener binds `NETSODY_SP_PROMETHEUS_PORT` inside
the container and the stack publishes it only on the same
`127.0.0.1:NETSODY_SP_PROMETHEUS_PORT`, so the in-container and host ports stay
aligned. Because that bind is not loopback from the container's point of view,
the stack requires `NETSODY_SP_PROMETHEUS_TOKEN`: `netsody-sp` refuses to
start a Prometheus listener on a non-loopback address without one. Scrapes
authorize with `Authorization: Bearer <token>`; anything else is answered 401.

The listener speaks plain HTTP, so the token travels in clear on every scrape.
Whenever it crosses a network, put a TLS-terminating proxy in front of the
listener instead of exposing it directly: the token alone does not protect the
metrics against an observer of the path.

## Start The Stack

Render and validate the Compose config:

```sh
docker compose --profile idp config --quiet
```

Start the stack with the embedded IdP profile:

```sh
docker compose --profile idp up -d
```

Watch certificate and startup logs:

```sh
docker compose logs -f traefik idp-config idp-certs dex netsody-sp-certbot netsody-sp netsody-controller netsody-dashboard
```

On first startup, `netsody-sp` can restart until Certbot has written the
certificate files into the shared `netsody_sp_letsencrypt` volume. This is
expected. Once the files exist, the next restart should start the Super Peer
normally.

Check service state:

```sh
docker compose ps
```

The dashboard should be reachable at:

```text
https://<NETSODY_CONTROLLER_DOMAIN>/
```

The controller Swagger UI should remain reachable at:

```text
https://<NETSODY_CONTROLLER_DOMAIN>/swagger-ui/
```

The embedded login page is served at:

```text
https://<NETSODY_CONTROLLER_DOMAIN>/idp/
```

The Super Peer should accept TCP and UDP traffic on:

```text
<NETSODY_SP_DOMAIN>:443
<NETSODY_SP_PROXY_PUBLIC_ADDRESSES>:<NETSODY_SP_PROXY_PORT_RANGE>/udp
```

## First Login

A fresh deployment has no account yet. On startup the controller writes one
bootstrap invitation for the first controller admin and logs its link once:

```sh
docker compose logs netsody-controller \
  | grep -oE 'https?://[^ ]*/invite/[A-Za-z0-9_-]*' | tail -1
```

Open that link at `https://<NETSODY_CONTROLLER_DOMAIN>/invite/<token>`, enter an
email address, display name, and a password of at least 15 characters. Accepting
creates the local account in Dex and grants controller-admin rights. A restart
before anyone accepts the invitation replaces the pending link, so read the last
match from the current start. After acceptance the log no longer contains a
usable bootstrap link. Sign in at the dashboard with that email address and
password.

The link is logged and not mailed. No mail server is needed for the first login.

### Without a mail server

The default `MAIL_TRANSPORT=log` records mail instead of delivering it. The
bootstrap invitation is always read from the controller log, and network or
admin invitations still work because the dashboard shows the invitation link
once for copying. Automatic invitation delivery requires configured SMTP
settings and `MAIL_NETWORK_INVITATION_ENABLED=true`.

There is no self-service password reset by email in this release. If a local
account password is lost, a controller admin can delete that account and invite
the address again; deleting the account removes its Dex password and sessions.

## Agents

The dashboard shows the exact `netsody login` command for your configured
controller. An agent asks the controller where to log in before it opens the
browser, so naming the controller is enough:

```sh
netsody login --controller https://<NETSODY_CONTROLLER_DOMAIN>/api
```

For the embedded IdP the controller answers with the issuer and public client id
of Dex. `--auth-url` and `--auth-client-id` remain as an override that pins a
provider explicitly, and they must always be supplied together.

Super Peers are not configured on the agent. They come from the networks the
node is a member of, which for this deployment is what the controller's
`SUPER_PEERS` sets. A dashboard older than this change still prints a
`--super-peer` argument; drop it, the agent rejects it.

## External OIDC Provider

The embedded Dex is the default. To use an external OIDC provider instead, set
`EMBEDDED_IDP_ENABLED=false` in `.env`, omit the `idp` profile from the start
command, and configure the provider:

```dotenv
EMBEDDED_IDP_ENABLED=false
OAUTH_CLIENT_ID=<controller-public-client-id>
OAUTH_PATH=https://idp.example.com/.well-known/openid-configuration
OAUTH_AUDIENCE=<controller-public-client-id>
OAUTH_AGENT_PATH=https://idp.example.com/.well-known/openid-configuration
OAUTH_AGENT_AUDIENCE=<agent-public-client-id>
NETSODY_DASHBOARD_OIDC_AUTHORITY=https://idp.example.com
NETSODY_DASHBOARD_OIDC_EXTRA_ORIGINS=
NETSODY_DASHBOARD_OIDC_CLIENT_ID=<controller-public-client-id>
NETSODY_DASHBOARD_DEVICE_AUTHORIZATION_URL=https://idp.example.com/device
NETSODY_DASHBOARD_AGENT_AUTH_URL=https://idp.example.com
NETSODY_DASHBOARD_AGENT_AUTH_CLIENT_ID=<agent-public-client-id>
```

Set `NETSODY_DASHBOARD_OIDC_EXTRA_ORIGINS` to space-separated origins when the provider's discovery document names an endpoint on a different host from the issuer.

Start the stack without the embedded IdP profile:

```sh
docker compose up -d
```

With an external provider, create the first controller admin in that provider
and mark the account as controller admin in the controller database after its
first sign-in:

```sh
docker compose exec netsody-controller-db psql -U service -d service-db \
  -c "UPDATE users SET admin = true WHERE email = 'admin@example.com';"
```

Current releases ignore `ADMIN_SUBJECTS`.

This section is the complete external-provider path; the standard Compose
services for Dex are not started when the `idp` profile is omitted.

## LDAP or Active Directory Login

Directory login and [LDAP directory sync](#ldap-directory-sync) are independent:
either works without the other. Login checks credentials through Dex; sync reads
people and groups into a network through the controller's own connection.

Dex supports LDAP and Active Directory connectors. Add the connector to the
live Dex configuration in the `idp_config` volume; `idp-config` keeps an existing
`config.yaml` across updates and writes the current image template beside it as
`dex.yaml.template`. Set `IDP_CONFIG_FORCE=1` only to reset the configuration
from the image template, which discards your edits.

Extract the live configuration, add the connector, write it back, and restart
Dex. The live `config.yaml` inside the volume is owned by the Dex user with mode
`0600`; the host working files below are created with `umask 077`, installed
with mode `0600`, and deleted after writing back:

```sh
(umask 077; docker compose --profile idp run --rm --no-deps --entrypoint sh idp-config \
  -c 'cat /run/netsody-idp-config/config.yaml' > dex-config.yaml)
(umask 077; docker compose --profile idp run --rm --no-deps --entrypoint sh idp-config \
  -c 'cat /run/netsody-idp-config/dex.yaml.template' > dex.yaml.template)
chmod 600 dex-config.yaml dex.yaml.template
# edit dex-config.yaml and add one connector below
docker compose --profile idp run --rm --no-deps \
  -v "$PWD/dex-config.yaml:/tmp/dex-config.yaml:ro" \
  --entrypoint sh idp-config \
  -c 'install -m 600 -o 1001 -g 1001 /tmp/dex-config.yaml /run/netsody-idp-config/config.yaml'
rm -f dex-config.yaml dex.yaml.template
docker compose --profile idp restart dex
```

If your directory uses a private CA, copy the CA certificate into the
configuration volume and reference it as `rootCA`:

```sh
docker compose --profile idp run --rm --no-deps \
  -v "$PWD/ldap-ca.crt:/tmp/ldap-ca.crt:ro" \
  --entrypoint sh idp-config \
  -c 'install -m 644 /tmp/ldap-ca.crt /run/netsody-idp-config/ldap-ca.crt'
```

Keep the existing YAML around the added `connectors:` list, and merge into the
existing list if you already use the optional OIDC connector. The complete
option reference is the Dex LDAP documentation:
`https://dexidp.io/docs/connectors/ldap/`.

Dex v2.46.1 converts `config.yaml` from YAML to JSON and unmarshals it into its
`Config` struct; missing optional fields keep their defaults and unknown fields
are ignored unless the `ConfigDisallowUnknownFields` feature flag is enabled.
The default `config.yaml` written by `idp-config` already contains every field
`Validate` requires (`issuer`, `storage`, `web`, plus the deployment fields), so
an unchanged operator copy still starts after an update that only adds optional
template values. To adopt new template values or a new Dex requirement without
losing your connectors, extract both files, compare them, copy the new or
changed template settings into your `dex-config.yaml` while keeping your
`connectors:` block, and write it back with the apply command above; otherwise
`IDP_CONFIG_FORCE=1` on `idp-config` resets to the new template and discards
your edits.

### Active Directory

Use a string attribute for `idAttr`. Dex v2.46.1 reads `idAttr` as a raw
string without decoding Active Directory binary values, so `objectGUID` fails
with invalid UTF-8 when Dex marshals sessions and tokens. Use
`sAMAccountName`; that name must stay unchanged and must not be reassigned to
another person, otherwise that person receives the Netsody account.

```yaml
connectors:
  - type: ldap
    id: active-directory
    name: Active Directory
    config:
      host: dc.example.com:636
      insecureNoSSL: false
      insecureSkipVerify: false
      rootCA: /run/netsody-idp-config/ldap-ca.crt
      bindDN: CN=svc-netsody,OU=Service Accounts,DC=example,DC=com
      bindPW: <bind-password>
      usernamePrompt: Email address
      userSearch:
        baseDN: OU=Users,DC=example,DC=com
        filter: "(objectClass=person)"
        username: userPrincipalName
        idAttr: sAMAccountName
        emailAttr: userPrincipalName
        nameAttr: cn
        preferredUsernameAttr: sAMAccountName
      groupSearch:
        baseDN: OU=Groups,DC=example,DC=com
        filter: "(objectClass=group)"
        userMatchers:
          - userAttr: DN
            groupAttr: member
        nameAttr: cn
```

### General LDAP Server

```yaml
connectors:
  - type: ldap
    id: ldap
    name: LDAP
    config:
      host: ldap.example.com:636
      insecureNoSSL: false
      insecureSkipVerify: false
      rootCA: /run/netsody-idp-config/ldap-ca.crt
      bindDN: cn=netsody,ou=services,dc=example,dc=org
      bindPW: <bind-password>
      usernamePrompt: Username
      userSearch:
        baseDN: ou=people,dc=example,dc=org
        filter: "(objectClass=inetOrgPerson)"
        username: uid
        idAttr: entryUUID
        emailAttr: mail
        nameAttr: cn
        preferredUsernameAttr: uid
      groupSearch:
        baseDN: ou=groups,dc=example,dc=org
        filter: "(objectClass=groupOfNames)"
        userMatchers:
          - userAttr: DN
            groupAttr: member
        nameAttr: cn
```

## LDAP Directory Sync

LDAP directory sync pulls users and groups from a generic LDAPv3 directory into
a network as members and network groups. It uses its own connection configured
in the dashboard under a network's **Users** page in **User Sync**, and needs no
Dex connector. Login can stay local, external OIDC, or the
[LDAP or Active Directory login](#ldap-or-active-directory-login) above.
Sync supports generic LDAPv3 directories, not Active Directory specific
attributes, and has no connection test or dry run.

User Sync is a preview feature, disabled by default. Enable it in `.env` for
every signed-in user of this deployment, or list specific OIDC subjects:

```dotenv
PREVIEW_USER_SYNC=*
```

Leave **Bind DN** empty for anonymous reads, or set both **Bind DN** and
**Bind password** to use a bind account. The defaults are LDAPS on port 636
with certificate verification, user scope `subtree`, user filter
`(objectClass=inetOrgPerson)`, ID attribute `entryUUID`, username attribute
`uid`, email attribute `mail`, display name attribute `cn`, group filter
`(objectClass=groupOfNames)`, group name attribute `cn`, and group member
attribute `member`. Set a group base DN only if directory groups should become
network groups.

### Allow the directory address

By default the controller connects to globally routable addresses only. If the
directory is on a private network, add its address or range to
`PROVISIONING_ALLOWED_TARGETS` in `.env`:

```dotenv
PROVISIONING_ALLOWED_TARGETS=10.20.0.0/16
```

`PROVISIONING_DENIED_TARGETS` refuses ranges after that; the longest matching
prefix wins and a deny wins a tie. Apply changed values by recreating the
controller:

```sh
docker compose --profile idp up -d
```

### Plaintext and unverified LDAP

LDAPS and StartTLS verify the directory's certificate by default. Selecting
plaintext `ldap` or switching certificate verification off is refused unless
the directory's IP address is in `PROVISIONING_INSECURE_LDAP_TARGETS`, for
example:

```dotenv
PROVISIONING_INSECURE_LDAP_TARGETS=10.20.5.10
```

The variable takes a comma-separated list of IP addresses or CIDR networks and
is empty by default, so plaintext LDAP and unverified certificates stay off
until an operator names the destination. It is separate from
`PROVISIONING_INSECURE_HTTP_TARGETS`; an entry in the HTTP list does not release
LDAP, and a hostname other than `localhost` or a `*.localhost` name is refused
when saving plaintext or unverified settings. Use LDAPS or StartTLS with
verification for other names.

### Trust an internal CA

There is no per-source CA setting. The controller verifies LDAPS and StartTLS
against its deployment trust store. To trust a private CA in this Compose stack,
put its PEM certificate beside the Compose file as `ldap-ca.crt` and create
`docker-compose.override.yml`:

```yaml
services:
  netsody-controller:
    entrypoint: ["/bin/sh", "-c"]
    command: ["update-ca-certificates && exec netsody-controller"]
    volumes:
      - ./ldap-ca.crt:/usr/local/share/ca-certificates/ldap-ca.crt:ro
```

Recreate the controller with `docker compose --profile idp up -d`. The override
adds the CA to the system trust store on each start while keeping the public
roots in the image. For a non-Compose deployment, add the CA to the system
trust store the controller reads, or set `SSL_CERT_FILE` to a PEM bundle that
contains the CA and any other roots the controller needs.

### Directory read access

The bind account, or anonymous reads when no bind DN is set, must be allowed to
search and read:

- the user base and configured scope, including entries selected by the user
  filter and the attributes configured for ID, username, email, and display
  name. The default `entryUUID` ID attribute is operational and may need to be
  granted explicitly.
- the group base and group filter when groups are configured, including the
  group ID, name, and member attributes (`member` for DN members or `memberUid`
  for usernames).
- the naming context that contains the user base when the controller looks up
  an owned person who disappeared from the selection by their ID attribute.
  Without that access, a person moved outside the user base looks deleted
  instead of deactivated.
- paged search results so the controller can read every matching entry beyond
  the server's size limit. The controller pages to the end and aborts the run on
  a directory error or size limit.

An LDAP directory can hide entries from a reader without returning an error.
People the reader can no longer see disappear from the snapshot and are treated
as gone: their memberships are removed, their devices leave the network, and
pending invitations are withdrawn. Restore read access before the next sync if
that access was lost.

### Example: select by group membership

To sync only members of one directory group, use an LDAP filter on an attribute
your directory maintains on the user entry, such as `memberOf`:

```text
User base DN      ou=people,dc=example,dc=org
User scope        subtree
User filter       (&(objectClass=inetOrgPerson)(memberOf=cn=netsody-users,ou=groups,dc=example,dc=org))
Email attribute   mail
Display name      cn
```

Use the directory's actual membership attribute if it does not provide
`memberOf`. People who stop matching the filter are deactivated rather than
removed, so a mistaken filter can be corrected.

### Example: directory with Unix groups

For a directory with POSIX accounts and `posixGroup` entries whose members are
listed by username in `memberUid`, use `memberUid` as the group member
attribute so usernames match the configured username attribute:

```text
User base DN               ou=people,dc=example,dc=org
User scope                 subtree
User filter                (objectClass=posixAccount)
Username attribute         uid
Email attribute            mail
Group base DN              ou=groups,dc=example,dc=org
Group filter               (objectClass=posixGroup)
Group name attribute       cn
Group member attribute     memberUid
```

The configured ID attribute must hold a unique, stable value for each user and
group. Keep `entryUUID` where the directory provides it. The group settings
mirror directory groups into network groups; they do not select people. People
are still selected by the user filter under the user base.

## Node Geolocation (Optional)

The controller can show the country and city for each node, derived from the
public IP address the controller already observes when a node reports its
status. This is optional and disabled by default.

Netsody resolves the location locally with a MaxMind GeoLite2-City database, so
node IP addresses are never sent to a third party.

### Get a MaxMind license key

Create a free MaxMind account and generate a license key:

- Sign up at `https://www.maxmind.com/en/geolite2/signup`.
- In your MaxMind account, create a license key under `Manage License Keys`.

Note your MaxMind account ID and license key.

### Enable geolocation

The stack includes an optional `geoipupdate` sidecar, behind the `geoip`
Compose profile, that keeps `GeoLite2-City.mmdb` current in a shared volume the
controller reads. MaxMind publishes database updates twice per week.

Set your MaxMind credentials and the database path in `.env`:

```dotenv
GEOIP_DB_PATH=/geoip/GeoLite2-City.mmdb
GEOIPUPDATE_ACCOUNT_ID=<maxmind-account-id>
GEOIPUPDATE_LICENSE_KEY=<maxmind-license-key>
```

Start the stack with the `geoip` profile added to the profiles you already use:

```sh
docker compose --profile idp --profile geoip up -d
```

The controller loads the database once at startup. On the very first run the
controller can start before `geoipupdate` has finished the initial download; if
so, restart the controller once the database file exists:

```sh
docker compose logs netsody-controller-geoip
docker compose restart netsody-controller
```

The controller logs `GeoIP database loaded from /geoip/GeoLite2-City.mmdb` when
geolocation is active. If `GEOIP_DB_PATH` is empty or the database is missing,
geolocation is simply disabled and the rest of the node status keeps working.

When you show the location in a user-facing surface, include the MaxMind
attribution, for example: `This product includes GeoLite2 data created by
MaxMind, available from https://www.maxmind.com`.

### Privacy

Node location is a separate item in the status privacy model. Users control it
with the `location` visibility toggle, independently of their exact IP address
(`ip_addresses`), so a user can share a coarse location without exposing the
observed public IP.

Nodes also report their local interface addresses with their status. Policy
conditions on `source.ip` are decided on the node against those addresses, not
against the public IP the controller observes, so the controller needs the same
addresses to say whether such a policy currently applies. The overlay's own
addresses, loopback and container or tunnel interfaces are not part of what a
node reports. These addresses sit behind the same `ip_addresses` visibility
toggle as the observed public IP: with the toggle off neither is shown, and
`source.ip` conditions are reported as unknown instead of decided.

## Operations

Restart the stack:

```sh
docker compose --profile idp restart
```

Stop the stack while keeping data:

```sh
docker compose down
```

Stop the stack and delete all Compose-managed data:

```sh
docker compose down --volumes
```

Inspect the effective configuration:

```sh
docker compose config
```

Backups must preserve the controller database, object storage, controller
service data, Dex state (`dex_data`, holding local accounts, signing keys and
sessions), IdP certificates and the ACME certificate volumes. Stop `dex` before
copying its SQLite file, or use SQLite's `.backup` inside the container, and
restore it before Dex starts.

## Updating an Existing Deployment

The old root stack could not start from its documented steps, so there is no
working old deployment to migrate. If you did run an earlier root stack, keep
its volumes: copy an existing controller secret from `/app/controller_secret`
into `/app/data/controller_secret` before recreating the controller, and either
keep the existing database password in `POSTGRES_PASSWORD` or rotate it once in
the database with `ALTER USER` before recreating PostgreSQL. The Chainguard
MinIO image runs as uid 65532: before recreating, make an existing MinIO data
volume owned by root writable for that uid, for example with a root helper
container running `chown -R 65532:65532 /data` on the volume, and keep the
existing S3 credentials in `.env` or rotate them in MinIO.

## Troubleshooting

If the controller image cannot be pulled, check that `docker login
registry.netsody.io` succeeded; an unauthenticated pull reports `unauthorized`.

If controller certificates fail, check `NETSODY_CONTROLLER_DOMAIN`, DNS, TCP
443, and the Traefik logs. Traefik uses the ACME TLS-ALPN challenge for the
controller so it does not intercept the Super Peer HTTP-01 challenge path.

If Super Peer certificates fail, check `NETSODY_SP_DOMAIN`, DNS, TCP 80, and
the `netsody-sp-certbot` logs. HTTP requests for the Super Peer domain are
routed to Certbot, not to the Super Peer.

If `netsody-sp` keeps restarting, check whether these files exist in the
`netsody_sp_letsencrypt` volume:

```text
/etc/letsencrypt/live/<NETSODY_SP_DOMAIN>/fullchain.pem
/etc/letsencrypt/live/<NETSODY_SP_DOMAIN>/privkey.pem
```

If they do not exist, solve the Certbot or DNS issue first. The Super Peer will
start once the files are present.

If direct peer paths work but relay fallback does not, check that
`NETSODY_SP_PROXY_PUBLIC_ADDRESSES` contains the host's reachable public IP
address or addresses and that UDP `NETSODY_SP_PROXY_PORT_RANGE` is published by
Docker and open in the host firewall.
