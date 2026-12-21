---
title: Alpine Linux
description: Install, run, upgrade, and remove Netsody on Alpine Linux with apk and OpenRC.
---

# Alpine Linux

Netsody runs on Alpine Linux 3.22 through 3.25 and `edge` on `x86_64` and `aarch64`.
The agent is distributed as an unsigned `.apk` package and runs under OpenRC.

The package installs the agent, adds the `netsody` service to the default runlevel, and starts the service.
The tray UI is available as a separate `netsody-ui` package.

## Before you start

- Use Alpine Linux 3.22 through 3.25 or `edge` on `x86_64` or `aarch64`.
- Run the installation and service commands as root.
- Have the device ready to pair with your Netsody account. See [Get Started](../get-started.mdx) for the pairing workflow.

Netsody does not publish an apk repository.
The packages are unsigned, so install them with `apk add --allow-untrusted`.

## Install

### Install with install.sh

The installer detects Alpine, downloads the agent package for the host architecture, and installs it with apk:

```sh
curl -sSf https://download.netsody.io/install.sh | sh
```

When the script does not run as root, it uses `sudo` or `doas`.

### Install the package manually

Download `netsody_<apkver>_<arch>.apk` from:

```text
https://download.netsody.io/binaries/alpine-<arch>/<version>/
```

Replace `<arch>` with `x86_64` or `aarch64`.
Replace `<version>` with the release version and `<apkver>` with the package version in the file name.
A release candidate `X.Y.Z-rc.N` is packaged as `X.Y.Z_rcN-r0`.

Install the downloaded package:

```sh
apk add --allow-untrusted ./netsody_<apkver>_<arch>.apk
```

On diskless hosts that run from RAM, pass `--force-non-repository` as well:

```sh
apk add --allow-untrusted --force-non-repository ./netsody_<apkver>_<arch>.apk
```

When OpenRC is running, the package adds the `netsody` service to the default runlevel and starts it.
In a container or chroot without OpenRC, the package does not start the service.

After installation, sign in with the Netsody UI or, as root, with the CLI:

```sh
netsody login
```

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

Reinstall a newer package to upgrade an Alpine installation.
Download the `netsody_<apkver>_<arch>.apk` for the new version and install it with the same command:

```sh
apk add --allow-untrusted ./netsody_<apkver>_<arch>.apk
```

The package restarts the service after the upgrade when it was running before.
Because Netsody has no apk repository, `apk upgrade` does not upgrade the agent.

Alpine agents can also install updates offered by the controller once the OpenRC update path and controller support for Alpine packages are available.
Check for an offered update and install it as root with:

```sh
netsody update --check
netsody update
```

If no Alpine build is offered, use the package reinstall above.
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

If the tray UI is installed, remove its package separately:

```sh
apk del netsody-ui
```

## Tray UI

The desktop tray UI is not part of the agent package.
Install `netsody-ui_<apkver>_<arch>.apk` from the same download directory with:

```sh
apk add --allow-untrusted ./netsody-ui_<apkver>_<arch>.apk
```

GNOME needs the AppIndicator extension to show the Netsody tray icon.

## DNS

Netsody DNS integration works on Alpine hosts that use NetworkManager, openresolv, or a plain `/etc/resolv.conf`.
openresolv is optional.

On hosts with a plain `/etc/resolv.conf`, another program can overwrite the file, for example busybox `udhcpc` on a DHCP event.
The agent detects the overwrite and applies its DNS settings again.

See [DNS](../manage/dns.md) for zones and name servers, and [Troubleshooting](../help/troubleshooting.md) for DNS resolver issues.

## Known limits

- Restarting Alpine's `nftables` service flushes Netsody's tables. The agent recreates them on its next apply.
