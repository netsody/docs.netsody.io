---
title: Nodes
description: Add, configure, inspect, update, disable, and remove nodes in Netsody.
---

# Nodes

## Nodes in a network

A device is a physical or virtual system running the Netsody agent. A node is that device's entry in a particular Netsody network. The same device can have separate node entries in multiple networks, with settings and management actions scoped to each network.

<figure>
  <img src="/img/nodes-list.jpeg" alt="Netsody controller Nodes page showing node hostnames, addresses, groups, last-seen status, versions, and operating systems" />
  <figcaption>The Nodes view lists each node's Netsody hostname, Netsody IP address, group membership, Netsody version, online status or last-seen time, and operating system type and version.</figcaption>
</figure>

## Add a node

Open **Nodes** in the network and select **Create Node**. Choose the onboarding path that fits the device:

- **An existing paired device:** Select a device already paired with your Netsody account and add it to the network.
- **A new device:** Select **Setup new device**, install the agent, pair the device with your account, and add it to the network. Follow [Get Started](../get-started.mdx#step-1-install-netsody) for the complete installation and pairing workflow.
- **A device using a join key:** Let the device join one network directly during setup, automation, or headless installation without first pairing it with a user's account. See [Join Keys](./join-keys.md) for creation and operational guidance.

Add only devices that should belong to the selected network. Account pairing alone does not add a device to every network available to that account.

## Node identity and settings

On first startup, the agent generates a cryptographic identity. The public key identifies the device, while the private key stays on the device. Use the local Netsody UI or `netsody status` to inspect the local identity.

Each network-specific node entry also has:

- A hostname and a Netsody IP address inside the network subnet.
- Optional groups used by policies and resources, in addition to the implicit `ALL` group.
- An optional comment for administrative context.

Use the node's **Edit** action to manage its editable network configuration, including its hostname, Netsody IP address, groups, and comment. The controller distributes the resulting node state through the [control plane](../architecture/network-management.mdx).

Nodes can be addressed by Netsody IP address or fully qualified hostname, such as `<hostname>.netsody.me`; a network with its own domain uses that suffix instead. Addressing does not by itself guarantee communication. The nodes must participate in the network and have working connectivity, hostnames require functioning [name resolution](./dns.md), and [policies](./policies.md) must allow the traffic.

## Enable, disable, or remove a node

**Enable and Disable** provide a reversible, network-scoped participation control. Disable stops the node from participating in this network's overlay communication while preserving its entry, membership, address, hostname, groups, policies, and other configuration. It does not delete the device, stop its agent, revoke its credentials, change its other networks, or mean Offline. Enable restores permission to participate with the existing configuration, without promising that the node will immediately be online or reachable.

**Remove** instead removes the node entry and its membership from this network. Use it when the device should no longer belong to the network, rather than when you want to pause participation and preserve the configuration for later. Removing a node does not delete the device or its entries in other networks. Add the device again if it needs to rejoin.

## Inspect status and access

Open a node to review its identity, editable settings, reported problems, and operational status. **Online** and **Offline** describe observed connectivity, while **Last Seen** helps you judge when the controller last heard from the device. Neither status is a synonym for the administrative Disabled setting.

The access views help you inspect the node's policy-granted relationships. Gateway information shows whether the node forwards traffic for [resources](./resources.md). An enabled node can still lack effective participation when its owner's membership in the network is deactivated; see [Users](./users.md) for roles and ownership. Connectivity and policies remain separate from these administrative states.

## Update the agent

On a controller-managed device, preview the offered update and then install it:

```bash
sudo netsody update --check
sudo netsody update
```

Use an elevated prompt on Windows. See the [agent update reference](../reference/agent-configuration.mdx#updates) for platform requirements, alternative versions, reinstallation, and manual upgrade cases.

## Operational guidance and troubleshooting

Use clear hostnames and comments that identify an owner, role, or location. Keep [groups](./groups.md) focused on access intent, review [policies](./policies.md) for the required communication, and remove node entries that are no longer needed.

If a node does not appear online or cannot reach another node or resource, check its participation, owner membership, connectivity, name resolution, and policy path. The [agent](../architecture/agent.mdx) and [connectivity](../architecture/connectivity.mdx) guides explain local behavior and peer connections. For step-by-step checks and local diagnostics, see [Troubleshooting](../help/troubleshooting.md).
