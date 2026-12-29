'use client'

import Link from 'next/link'
import { useState } from 'react'

import { ExampleFrame } from '@/components/example-frame'
import { CodeBlock } from '@/components/site/code-block'
import { PreviewPanel } from '@/components/site/preview-panel'
import { Section } from '@/components/site/section'
import { SectionHeader } from '@/components/site/section-header'
import { SegmentedControl } from '@/components/site/segmented-control'

const JSX_CODE = `<Form defaultValues={defaults}>
  {(form) => <>
    <form.TextField name="name" label="Project name" />
    <form.TextField name="email" label="Work email" />
    <form.Grid columns={2}>
      <form.SelectField name="plan" label="Plan" options={plans} />
      <form.NumberField name="seats" label="Team members" />
    </form.Grid>
    <form.SwitchField name="updates" label="Send product updates" />
    <form.SubmitButton>Create workspace</form.SubmitButton>
  </>}
</Form>`

const JSON_CODE = `{
  "version": 1,
  "children": [
    { "type": "text", "name": "name", "label": "Project name" },
    { "type": "text", "name": "email", "label": "Work email" },
    { "type": "block", "component": "Section", "columns": 2,
      "children": [
        { "type": "select", "name": "plan", "label": "Plan",
          "defaultValue": "team", "options": [
            { "label": "Starter", "value": "starter" },
            { "label": "Team", "value": "team" },
            { "label": "Business", "value": "business" }
          ] },
        { "type": "number", "name": "seats", "label": "Team members" }
      ] },
    { "type": "switch", "name": "updates", "label": "Send product updates" },
    { "type": "block", "component": "SubmitButton" }
  ]
}`

export function FormShowcase() {
	const [mode, setMode] = useState<'jsx' | 'json'>('jsx')
	return (
		<Section className='border-t border-border bg-background'>
			<SectionHeader
				eyebrow='02 / Forms'
				title='One form. Two ways to build it.'
				description='Compose fields in JSX or describe them as data. Switch the view to see the same form rendered from each approach.'
				reveal
			/>
			<PreviewPanel
				title='Create your workspace'
				controls={
					<SegmentedControl
						label='Form representation'
						options={[
							{ value: 'jsx', label: 'JSX' },
							{ value: 'json', label: 'JSON schema' },
						]}
						value={mode}
						onChange={setMode}
					/>
				}
				data-reveal='scroll'
				className='mt-block'
			>
				<div className='grid lg:grid-cols-2'>
					<div className='bg-background p-panel'>
						<ExampleFrame
							key={mode}
							kit='shadcn'
							surface='landing'
							slug={mode === 'jsx' ? 'form-landing' : 'form-landing-schema'}
						/>
					</div>
					<div className='min-w-0 border-t border-border bg-muted p-panel text-foreground lg:border-t-0 lg:border-l'>
						<p className='mb-4 text-xs text-muted-foreground'>
							{mode === 'jsx' ? 'workspace-form.tsx' : 'workspace-form.json'} · excerpt; some defaults and props omitted
						</p>
						<CodeBlock
							code={mode === 'jsx' ? JSX_CODE : JSON_CODE}
							label={mode === 'jsx' ? 'JSX form code excerpt' : 'JSON schema code excerpt'}
							className='max-h-[560px] rounded focus-visible:outline-offset-4'
						/>
					</div>
				</div>
			</PreviewPanel>
			<p
				data-reveal='scroll'
				className='mt-4 text-sm text-muted-foreground'
			>
				Switching representations resets this example.{' '}
				<Link
					href='/docs/form'
					className='font-semibold text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link'
				>
					Explore forms →
				</Link>
			</p>
		</Section>
	)
}
