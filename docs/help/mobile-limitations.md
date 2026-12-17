---
title: Mobile Limitations
description: Platform limitations of the Netsody apps for Android and iOS/iPadOS.
---

# Mobile Limitations

The Netsody apps for Android and iOS/iPadOS connect the device through a system VPN service. The operating system fixes where the tunnel sends from, and Private DNS on Android bypasses Netsody DNS.

## Source address of a tunnel with several networks

The VPN interface of the operating system cannot name a gateway for a forwarded subnet, so the device sends every packet from the first address of the interface, whichever network the destination belongs to. The app rewrites that source address to one that the destination's network admits, so nodes, custom routes and resources of every enabled network are reachable at the same time. This includes domain resources and the host routes that they derive.

Two restrictions remain:

- A program on the device that binds another overlay address explicitly gets no answers on that address. Peers answer the first address of the tunnel, whichever overlay address they used.
- Joining or leaving a network can change which address is the first one, because the app uses the numerically lowest overlay address. Connections that are open at that moment break.

## Private DNS on Android

Netsody DNS does not work on Android while Private DNS is set to a specific provider hostname. Android sends private DNS traffic through the active VPN and allows the VPN service to add neither DNS servers nor DNS entries. The Netsody app therefore leaves its DNS server off the VPN interface.

The device then does not resolve:

- Node hostnames, which use `<hostname>.netsody.me` by default.
- Records from the [DNS zones](../manage/dns.md) of your network.
- Domains that your network forwards to its [name servers](../manage/dns.md).

Set Private DNS to **Automatic** or **Off** to use Netsody DNS on the device.

## Related pages

- [Multiple networks](../manage/networks.md#multiple-networks)
- [Resources](../manage/resources.md)
