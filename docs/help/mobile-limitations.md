---
title: Mobile Limitations
description: Platform limitations of the Netsody apps for Android and iOS/iPadOS.
---

# Mobile Limitations

The Netsody apps for Android and iOS/iPadOS connect the device through a system VPN service. Some operating system restrictions limit what these apps can do when a device joins several networks, or when Android uses Private DNS.

## One tunnel address with several networks

Outgoing traffic of the tunnel uses a single address, the numerically lowest overlay address of the enabled networks. Two restrictions follow:

- A program on the device that binds another overlay address explicitly gets no answers on that address. Peers answer the tunnel's address, whichever overlay address they used.
- Joining or leaving a network can change the tunnel's address. Connections that are open at that moment break.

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
