export const PROJECT_TEMPLATES = [
  {
    id: 'tmpl-1',
    name: 'Hardware & Firmware Subsystem',
    description: 'Structured for schematic capture, PCB bring-up, RTOS driver bring-up, and environmental qualification.',
    category: 'Hardware' as const,
    tags: ['Hardware', 'Firmware', 'Bench-Test'],
    initialTaskTitles: [
      'Schematic review and bill of materials freeze',
      'PCB layout design rule checking',
      'Bench test power rail sequencing and oscilloscope probe',
      'Flash bootloader and verify UART debug shell'
    ]
  },
  {
    id: 'tmpl-2',
    name: 'Cloud & Edge Software Service',
    description: 'Optimized for microservice APIs, containerization, unit testing, and continuous deployment.',
    category: 'Software' as const,
    tags: ['Software', 'Cloud', 'API'],
    initialTaskTitles: [
      'Define OpenAPI 3.1 contract and data schemas',
      'Implement core repository and business logic handlers',
      'Configure automated CI/CD unit and integration test pipeline',
      'Deploy canary release to staging environment'
    ]
  },
  {
    id: 'tmpl-3',
    name: 'Plant Floor IIoT Rollout',
    description: 'Designed for industrial edge nodes, PLC communication, SCADA integration, and plant qualification.',
    category: 'Plant Operations' as const,
    tags: ['IIoT', 'OPC-UA', 'SCADA'],
    initialTaskTitles: [
      'Site survey and industrial Ethernet drop audit',
      'Install and provision edge gateway nodes',
      'Map Modbus / OPC-UA register telemetry tags',
      'Validate telemetry streaming during full production run'
    ]
  },
  {
    id: 'tmpl-4',
    name: 'Blank Custom Project',
    description: 'Start with a clean slate for custom organization, ad-hoc initiatives, or research.',
    category: 'Research' as const,
    tags: ['General'],
    initialTaskTitles: []
  }
]
