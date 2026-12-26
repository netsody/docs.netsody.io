---
title: Alpine Linux
description: Install, run, upgrade, and remove Netsody on Alpine Linux with apk and OpenRC.
---

# Alpine Linux

This page documents the coordinated release that adds Alpine support to the agent and the controller.
That release supports Alpine Linux 3.22 through 3.25 and `edge` on `x86_64` and `aarch64`, and provides the agent and tray UI as unsigned `.apk` packages, OpenRC service management, in-app update through apk, and DNS integration for NetworkManager, openresolv, and plain `/etc/resolv.conf` hosts.
Earlier releases contain no Alpine packages, and the controller does not offer Alpine builds to nodes running them.

## Before you start

- Use a host booted with OpenRC.
- Run the installation and service commands from a root shell.

The packages are unsigned, so install them with `apk add --allow-untrusted`.

## Install

### Install with install.sh

The installer detects Alpine, downloads the agent package for the host architecture, and installs it with `apk add --allow-untrusted`:

```sh
curl -sSf https://download.netsody.io/install.sh | sh
```

On a diskless host that runs from RAM, the installer passes `--force-non-repository` as well.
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

For version `1.2.3`, the `alpine-x86_64/1.2.3/` directory holds `netsody_1.2.3-r0_x86_64.apk`; the `alpine-aarch64/1.2.3/` directory holds the `aarch64` file.
A release candidate `X.Y.Z-rc.N` is packaged as `X.Y.Z_rcN-r0`, so `1.2.3-rc.1` becomes `netsody_1.2.3_rc1-r0_x86_64.apk`.

Install the downloaded package:

```sh
apk add --allow-untrusted ./netsody_<apkver>_<arch>.apk
```

On a diskless host that runs from RAM, pass `--force-non-repository` as well:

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

`/etc/conf.d/netsody` holds environment overrides for the service.
The package sets the Linux defaults there with the `: ${VAR=default}` idiom, so a value that you assign in the file takes precedence over the default.
The variables are `NETSODY_UDP_SOCKETS`, `NETSODY_C2D_THREADS`, `NETSODY_D2C_THREADS`, and `NETSODY_TUN_THREADS`; each defaults to `1`.
Restart the service after editing the file.

## Upgrade

Netsody publishes no apk repository, so `apk upgrade` does not upgrade the agent.
Install a newer package with the `apk add --allow-untrusted` command from [Install the package manually](#install-the-package-manually), adding `--force-non-repository` on a diskless host.
The package restarts the service after the upgrade when it was running before, unless the in-app updater deferred the restart so it can restart the agent itself.

### Update with the controller

In-app update installs the Alpine package through apk while the agent runs under OpenRC.
It requires an agent installed from the `netsody` package and a controller that offers an Alpine build.

See [Updates](../reference/agent-configuration.mdx#updates) for the general update commands, including previewing an offer and selecting a version.
The reference shows them with `sudo`; run them from a root shell on Alpine.
The update restarts the agent, and an update that includes the tray UI also restarts a running `netsody-ui`.
If the controller offers no Alpine build, install the newer package as described above.

Under OpenRC, the in-app update appends the output of apk to `/var/log/netsody/update.log`.
Read this file when an update fails:

```sh
tail -n 50 /var/log/netsody/update.log
```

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

The `netsody-ui` package does not depend on the `netsody` package, so `apk del netsody` leaves it installed.
Remove it separately:

```sh
apk del netsody-ui
```

## Tray UI

The tray UI is a separate `netsody-ui` package; it is not part of the agent package.
Download `netsody-ui_<apkver>_<arch>.apk` from the same `<version>` directory and install it:

```sh
apk add --allow-untrusted ./netsody-ui_<apkver>_<arch>.apk
```

For the same example version, the file is `netsody-ui_1.2.3-r0_x86_64.apk`.
On a diskless host, pass `--force-non-repository` as well.
GNOME needs the AppIndicator extension to show the Netsody tray icon.

The `x86_64` package supports Alpine Linux 3.22 through 3.25 and `edge`.
The `aarch64` package is built for each release, but has not been tested on a host yet.

## DNS

Netsody integrates with the host's DNS setup on Alpine hosts that use NetworkManager, openresolv, or a plain `/etc/resolv.conf`.
openresolv is optional.

See [DNS](../manage/dns.md) for zones and name servers.

## Known limits

### Restarting the nftables service

Restarting or reloading Alpine's `nftables` service flushes the whole ruleset, including Netsody's tables.
From then until the agent's next apply, the node has no Netsody packet filter rules.
The agent checks for missing rules and normally starts that apply itself.
To make the agent apply its rules again without waiting for that check, restart it:

```sh
rc-service netsody restart
```

Avoid restarting or reloading `nftables` while the agent is running.
