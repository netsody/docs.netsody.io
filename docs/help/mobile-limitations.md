---
title: Mobile Limitations
description: Platform limitations of the Netsody apps for Android and iOS/iPadOS.
---

# Mobile Limitations

The Netsody apps for Android and iOS/iPadOS connect the device through a system VPN service. Some operating system restrictions limit what these apps can do when a device joins several networks, or when Android uses Private DNS.

## Resources for additional networks

On Android and iOS/iPadOS, resources are supported only for the first enabled network. Resources that belong to another network are ignored. This covers IPv4 address and subnet resources as well as domain resources, because the host routes that a domain resource derives follow the same rule.

The VPN interface of the operating system cannot name a gateway for a forwarded subnet, so the system always uses the first address of the interface as the source address. If that address does not belong to the network that owns the resource, delivery fails.

Direct communication with other Netsody nodes works as expected, whatever network they belong to.

To use a resource that belongs to another network:

- Keep only the network that you need enabled on the device.
- Install the Netsody agent on the system you want to reach, so that it is reachable over its own overlay IP.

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
