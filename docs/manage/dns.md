---
title: DNS
description: Configure custom DNS records and choose the name servers your nodes use.
---

# DNS

Netsody runs a local DNS resolver on every node with DNS integration enabled. This gives you one place to control name resolution across your network: create the names your services use and decide which DNS servers answer queries for internal and public domains.

- **Zones** let you create custom DNS records. Give internal services memorable names, or point an existing name at your own service instead of using the answer from another DNS server. The local resolver answers from your records and covers the zone's entire domain and subdomains.
- **Name servers** let you choose which DNS servers handle queries. Keep selected domains on a private DNS server reachable through Netsody, or choose the resolver your nodes should use for other lookups.

<figure>
  <img src="/img/dns-zones-list.jpeg" alt="Netsody controller DNS Zones view showing an internal service zone, an Engineering lab zone, and a public GitLab name resolved through the overlay" />
  <figcaption>Create zones for internal services, restrict a zone to selected groups, or point an existing public name at a service inside your Netsody network.</figcaption>
</figure>

<figure>
  <img src="/img/dns-name-servers-list.jpeg" alt="Netsody controller Name Servers view showing a private Active Directory resolver and a Quad9 DoH resolver for all domains" />
  <figcaption>Send selected domains to your own resolver and handle everything else with the upstream DNS service of your choice.</figcaption>
</figure>

Groups scope both zones and name servers. An entry with no groups applies to every member. Otherwise, it applies to nodes that belong to at least one of its groups. This is a membership filter, not a policy that grants network access.

## Split DNS and catch-all name servers

A name server with one or more domains provides split DNS. Only queries for those domains are forwarded to it. Other queries continue through the resolution paths derived from the host and the rest of the network configuration.

A name server without domains is a catch-all. Declaring the root domain `.` has the same effect. It becomes the default resolver of every node to which the entry applies and replaces the upstream resolvers that the agent would otherwise derive from the host.

On Linux, the agent registers the `~.` routing domain and enables the default DNS route on the Netsody link. Other platforms use their native DNS configuration mechanisms. Consequently, a catch-all with no groups changes name resolution for every member, not only name resolution within the Netsody network.

For help with mail servers and other resolver-dependent services, see [Troubleshooting](../help/troubleshooting.md#public-resolvers-as-name-servers-and-dnsbl-open-resolver-errors).

## DNS Integration settings

The **Settings** tab controls how this network uses DNS on its nodes:

- **DNS Integration:** Turn it off to run this network's nodes without DNS integration. Their devices do not set up the network's node hostnames, zones, or name servers.
- **Excluded Groups:** Exclude selected groups to turn DNS integration off only for their members. The rest of the network keeps using Netsody DNS.
- **DNS Domain:** Choose the domain used for this network's node hostnames. Leave it empty to use the built-in default, `netsody.me`.

See [Networks](./networks.md#hostnames-and-dns) for more about node hostnames and network domains.
