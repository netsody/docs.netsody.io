---
title: OpenWrt
description: Use an OpenWrt router as a Netsody gateway node and share its overlay access with LAN devices.
---

# OpenWrt

An OpenWrt router can join Netsody as a node, provide access to devices on its LAN as a gateway node, and share its own overlay access with those LAN devices.
The gateway node and LAN sharing roles work in opposite directions and can be used independently.

## Before you start

Netsody supports OpenWrt 21.02 through 24.10 on aarch64 and x86_64 routers.
The router must be able to reach its LAN destinations, and the LAN subnet must not overlap the Netsody overlay subnet or another route the nodes need.

The examples below use LAN subnet `192.168.8.0/24`.
Replace it with the router's actual LAN subnet.

## Install and join

In the Netsody controller, open your network and go to **Nodes**, select **Create Node**, then choose **Setup new device** and **OpenWrt**.
Follow the setup dialog to install the package and join the router to the network.

The package installs and enables the Netsody service.
Once the router appears as a node, continue with either or both of the roles below.

## Use the router as a gateway node

A gateway node lets other Netsody nodes reach devices on its LAN that do not run the Netsody agent.
This direction does not require LAN sharing.

In the controller, open **Resources** and create a [resource](../manage/resources.md) with:

- **Destination**: the router's LAN subnet, such as `192.168.8.0/24`.
- **Gateway**: the OpenWrt router's node.
- **Groups**: the groups whose member nodes need the route to this LAN.

A resource provides a route but grants no access on its own.
Open **Policies** and create or update a [policy](../manage/policies.md) that allows the intended source nodes or groups to reach the new resource or one of its resource groups.
Use rules to restrict protocols and ports where possible.

A remote node allowed by that policy can now reach a LAN device at its LAN IP address through the router.

## Share overlay access with the LAN

LAN sharing works in the opposite direction: devices on the router's LAN can reach Netsody without running an agent.
The router forwards their traffic and masquerades it with its own overlay address, so LAN devices appear in the overlay as the router's node.
The router's groups and policies determine what those devices may reach, and other nodes see the router as the source.

LAN sharing is off by default.
Only enable it on a trusted LAN, because every device on that LAN receives the router's overlay access.

To turn LAN sharing on, run these commands on the router over SSH:

```sh
uci set netsody.main.lan_sharing='1'
uci commit netsody
/etc/init.d/netsody reload
```

LAN devices can now reach node overlay addresses and resource addresses that the router's policies allow.
Use IP addresses rather than overlay names or domain resources, as explained under [Known limits](#known-limits).

To turn LAN sharing off again:

```sh
uci set netsody.main.lan_sharing='0'
uci commit netsody
/etc/init.d/netsody reload
```

Reloading the service applies the selected setting to the OpenWrt firewall.
With LAN sharing disabled, LAN devices no longer have overlay access through the router, while the router remains a Netsody node and can continue to serve as a gateway node.

## Keep the node identity through a sysupgrade

The package preserves `/etc/netsody/` during a configuration-preserving firmware sysupgrade.
This directory contains the Netsody configuration and the router's node identity, so the router keeps its identity instead of appearing as a new node.

The LAN sharing option remains in the preserved UCI configuration.
If the new firmware image does not include Netsody, reinstall the package using the installation method in the controller's setup dialog, without joining the router as a new device.

## Known limits

- Netsody packages support OpenWrt 21.02 through 24.10 on aarch64 and x86_64 only.
- Devices using LAN sharing can reach overlay and resource IP addresses, but cannot use Netsody overlay names or domain resources.
- Devices using LAN sharing cannot use an exit node to route their Internet traffic through Netsody.
