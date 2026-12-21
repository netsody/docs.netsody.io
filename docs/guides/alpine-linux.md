---
title: Alpine Linux
description: Install, run, upgrade, and remove Netsody on Alpine Linux with apk and OpenRC.
---

# Alpine Linux

Netsody supports Alpine Linux 3.22 through 3.25 and `edge` on `x86_64` and `aarch64`.
The agent is distributed as an unsigned `.apk` package and runs under OpenRC.

Alpine packages are published with the release that adds Alpine support; earlier releases do not include them.
The behavior below applies to that release.
In-app update additionally requires an agent release that supports in-app update under OpenRC and a controller that offers Alpine builds; see [Update with the controller](#update-with-the-controller).

## Before you start

- Use a host booted with OpenRC.
- Run the installation and service commands as root.

The packages are unsigned, so install them with `apk add --allow-untrusted`.

## Install

### Install with install.sh

The installer detects Alpine, downloads the agent package for the host architecture, and installs it with `apk add --allow-untrusted`:

```sh
curl -sSf https://download.netsody.io/install.sh | sh
```

On diskless hosts, the installer passes `--force-non-repository` as well.
When the script does not run as root, it uses `sudo` or `doas`.

### Install the package manually

Download `netsody_<apkver>_<arch>.apk` from:

```text
https://download.netsody.io/binaries/alpine-<arch>/<version>/
```

The path and file name use three placeholders:

- `<arch>` is the package architecture, `x86_64` or `aarch64`.
- `<version>` is the release version, for example `1.2.3`.
- `<apkver>` is the apk package version, for example `1.2.3-r0`.

Release `1.2.3` is published in the `alpine-x86_64/1.2.3/` directory as `netsody_1.2.3-r0_x86_64.apk`; the `alpine-aarch64/1.2.3/` directory holds the `aarch64` file.
A release candidate `X.Y.Z-rc.N` is packaged as `X.Y.Z_rcN-r0`, so `1.2.3-rc.1` becomes `netsody_1.2.3_rc1-r0_x86_64.apk`.

Install the downloaded package:

```sh
apk add --allow-untrusted ./netsody_<apkver>_<arch>.apk
```

On diskless hosts that run from RAM, pass `--force-non-repository` as well:

```sh
apk add --allow-untrusted --force-non-repository ./netsody_<apkver>_<arch>.apk
```

The package adds the `netsody` service to the default runlevel and starts it.
After installation, pair the device with your account as described in [Get Started](../get-started.mdx).

## Service

Manage the agent with OpenRC:

```sh
rc-service netsody start
rc-service netsody stop
rc-service netsody restart
rc-service netsody status
```

The service logs to syslog.
On a default Alpine installation, read the entries in `/var/log/messages`:

```sh
tail -f /var/log/messages
```

The package sets the agent's Linux environment defaults in `/etc/conf.d/netsody`.
Edit that file to override them, then restart the service.

## Upgrade

Netsody publishes no apk repository, so `apk upgrade` does not upgrade the agent.
Install a newer package with the `apk add --allow-untrusted` command from [Install the package manually](#install-the-package-manually), adding `--force-non-repository` on diskless hosts.
The package restarts the service after the upgrade when it was running before, unless the in-app updater deferred the restart so it can restart the agent itself.

### Update with the controller

In-app update on Alpine needs an agent release that supports in-app update under OpenRC and a controller that offers Alpine builds.
The agent must also be installed from the `netsody` package.
When either part is missing, the node cannot install updates in place; reinstall the package as described above.

When the controller offers an Alpine build, preview and install it as root:

```sh
netsody update --check
netsody update
```

`--check` previews the offered update without installing it.
`netsody update` installs the offered build, restarts the agent, and restarts a running tray UI when the update includes the tray UI.
If no Alpine build is offered, install the newer package as described above.

See the [agent update reference](../reference/agent-configuration.mdx#updates) for the general update behavior.

## Remove

Remove the agent package:

```sh
apk del netsody
```

The package stops the service and removes it from the default runlevel.
`/etc/netsody` is kept, including the device identity and local configuration.
To remove those as well:

```sh
rm -rf /etc/netsody
```

## Tray UI

The Alpine release provides the tray UI as a separate `netsody-ui` package; it is not part of the agent package.
Download `netsody-ui_<apkver>_<arch>.apk` from the same `<version>` directory and install it:

```sh
apk add --allow-untrusted ./netsody-ui_<apkver>_<arch>.apk
```

For example, release `1.2.3` provides `netsody-ui_1.2.3-r0_x86_64.apk`.
GNOME needs the AppIndicator extension to show the Netsody tray icon.

## DNS

The Alpine release adds DNS integration for hosts that use NetworkManager, openresolv, or a plain `/etc/resolv.conf`.
openresolv is optional.

See [DNS](../manage/dns.md) for zones and name servers.

## Known limits

- Restarting Alpine's `nftables` service flushes Netsody's tables. The agent recreates them on its next apply.
