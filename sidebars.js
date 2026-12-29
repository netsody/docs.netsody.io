/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */

// @ts-check

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  tutorialSidebar: [
    {
      type: 'doc',
      id: 'index',
      label: 'Introduction',
    },
    {
      type: 'doc',
      id: 'get-started',
      label: 'Get Started',
    },
    {
      type: 'category',
      label: 'Manage',
      link: {
        type: 'generated-index',
        description: 'Manage nodes, groups, policies, resources, users, and join keys in the Netsody controller.',
        slug: '/manage',
      },
      items: [
        'manage/nodes',
        'manage/groups',
        'manage/policies',
        'manage/resources',
        'manage/dns',
        'manage/users',
        'manage/join-keys',
      ],
    },
    {
      type: 'category',
      label: 'How Netsody Works',
      link: {
        type: 'generated-index',
        description: 'Understand the controller, agent, access enforcement, and connectivity model.',
        slug: '/architecture',
      },
      items: [
        'architecture/connectivity',
        'architecture/super-peers',
        'architecture/network-management',
        'architecture/agent',
      ],
    },
    {
      type: 'category',
      label: 'Guides',
      link: {
        type: 'generated-index',
        description: 'Task-based guides for running specific workloads and services over Netsody.',
        slug: '/guides',
      },
      items: [
        'guides/alpine-linux',
        'guides/kubernetes',
        'guides/openwrt',
      ],
    },
    {
      type: 'category',
      label: 'Reference',
      link: {
        type: 'generated-index',
        description: 'Reference material for the Netsody agent and its configuration.',
        slug: '/reference',
      },
      items: [
        'reference/agent-configuration',
      ],
    },
    {
      type: 'doc',
      id: 'self-hosting',
      label: 'Self-Hosting',
    },
    {
      type: 'category',
      label: 'Help',
      link: {
        type: 'generated-index',
        description: 'Troubleshooting and support information.',
        slug: '/help',
      },
      items: [
        'help/troubleshooting',
        'help/mobile-limitations',
      ],
    },
    {
      type: 'category',
      label: 'Other',
      link: {
        type: 'generated-index',
        description: 'Additional documentation for non-controller-managed Netsody networks.',
        slug: '/other',
      },
      items: [
        'other/manually-managed-networks',
      ],
    },
    {
      type: 'doc',
      id: 'glossary',
      label: 'Glossary',
    },
  ],
};

module.exports = sidebars;
