'use client'

import React from 'react'
import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {apiVersion, dataset, projectId} from './sanity/env'
import {schema} from './sanity/schemaTypes'
import {structure} from './sanity/structure'
import PwaInstallButton from './app/components/PwaInstallButton'

function CustomStudioLayout(props: any) {
  return React.createElement(
    React.Fragment,
    null,
    props.renderDefault(props),
    React.createElement(
      'div',
      {
        style: {
          position: 'fixed',
          bottom: '16px',
          right: '16px',
          zIndex: 100,
        },
      },
      React.createElement(PwaInstallButton)
    )
  )
}

export default defineConfig({
  basePath: '/studio',
  projectId,
  dataset,
  schema,
  plugins: [structureTool({structure})],
  studio: {
    components: {
      layout: CustomStudioLayout,
    },
  },
})