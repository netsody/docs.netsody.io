---
title: Networks
description: Manage Netsody networks in the controller.
---

# Networks

A Netsody network is a private overlay network that belongs to a user. The owner decides which other users and nodes are added to or shared into the network. The network provides the address space in which its nodes communicate.

## When to create a network

Create separate networks for separate trust zones or administrative boundaries. Common examples include:

- Company devices and internal services.
- A home or lab environment.
- A contractor or partner access environment.
- A test network for rollout validation.

Avoid putting unrelated environments into one broad network just because it is technically possible. Policies can restrict access, but separate networks make ownership and troubleshooting clearer.

## Address ranges

Each network has a name and a private IPv4 subnet range. The name is used for display and log output. The subnet defines the overlay address space used by the nodes in this network.

Choose a private IPv4 range from [RFC1918](https://datatracker.ietf.org/doc/html/rfc1918):

- `10.0.0.0/8`
- `172.16.0.0/12`
- `192.168.0.0/16`

The range must not overlap with:

- The local LANs used by participating devices.
- Other Netsody networks used by the same devices.
- Private networks reachable through Netsody resources.

Overlapping subnets can make resources ambiguous and can prevent traffic from reaching the intended destination.

The last usable address before the broadcast address is reserved by Netsody and must not be assigned to a node.

## Hostnames and DNS

By default, member hostnames are published under `netsody.me`, for example `<hostname>.netsody.me`. Set the network's `domain` to publish them under another domain instead.

The network's `[dns]` section controls DNS integration. Set `enabled = false` to switch it off for every member, or list group names in `disabled_groups` to switch it off only for those groups. An agent can override either choice locally with its own `[dns] disabled` setting. Status output continues to show configured hostnames when DNS integration is off.

For the TOML format, see [Manually Managed Networks](../other/manually-managed-networks.mdx#hostnames-and-dns).

## Multiple networks

Devices can be part of multiple Netsody networks at the same time. This is useful when different networks serve different administrative purposes, for example a private home network and an organizational network.

When a device joins multiple networks, make sure the subnet ranges do not overlap.

The Netsody apps for Android and iOS/iPadOS select the source address of the tunnel, so nodes, custom routes and resources of every enabled network are reachable. See [Mobile Limitations](../help/mobile-limitations.md) for the restrictions that remain.

## Related tasks

- Add nodes in [Nodes](./nodes.md).
- Organize access targets in [Groups](./groups.md).
- Allow communication in [Policies](./policies.md).
- Add private resources in [Resources](./resources.md).
