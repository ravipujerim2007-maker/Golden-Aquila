import { Camera, MapPin, Send } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { PageHeader } from '../components/PageHeader'
import { Button } from '../components/Button'
import { useState } from 'react'
import { createHazardReport } from '../data/reportService'
import type { HazardSeverity, HazardType } from '../types'

interface HazardFormData {
  hazardType: string
  severity: string
  location: string
  roadSegment: string
  description: string
  latitude: number
  longitude: number
}

export function HazardReporting() {
  const [submitMessage, setSubmitMessage] = useState('')
  const [submitError, setSubmitError] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<HazardFormData>({
    defaultValues: {
      hazardType: 'Waterlogging',
      severity: 'Moderate',
      location: '',
      roadSegment: '',
      description: '',
      latitude: 17.385,
      longitude: 78.4867,
    },
  })

  const onSubmit = async (data: HazardFormData) => {
    setSubmitMessage('')
    setSubmitError(false)

    const typeMap: Record<string, HazardType> = {
      Waterlogging: 'waterlogging',
      'Blocked bridge': 'blockedBridge',
      'Downed power lines': 'downedPowerLines',
    }
    const severityMap: Record<string, HazardSeverity> = {
      Low: 'low',
      Moderate: 'moderate',
      High: 'high',
      Critical: 'critical',
    }

    try {
      await createHazardReport({
        hazardType: typeMap[data.hazardType] ?? 'other',
        severity: severityMap[data.severity] ?? 'moderate',
        latitude: data.latitude,
        longitude: data.longitude,
        description: data.description,
        location: data.location,
        roadSegment: data.roadSegment,
      })
      setSubmitMessage('Report submitted. It will not affect routes until an admin verifies it.')
      reset()
    } catch (error: unknown) {
      setSubmitError(true)
      setSubmitMessage(
        error instanceof Error
          ? error.message
          : 'Unable to submit the hazard report.',
      )
    }
  }

  const fieldClass =
    'mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-cyan-500'

  return (
    <>
      <PageHeader
        title="Hazard Reporting"
        description="Submit a location-based hazard report for verification"
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <form onSubmit={handleSubmit(onSubmit)} className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-300">
              Hazard type
              <select className={fieldClass} {...register('hazardType')}>
                <option>Waterlogging</option>
                <option>Blocked bridge</option>
                <option>Downed power lines</option>
              </select>
            </label>

            <label className="text-sm font-medium text-slate-300">
              Severity
              <select className={fieldClass} {...register('severity')}>
                <option>Low</option>
                <option>Moderate</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </label>
          </div>

          <label className="mt-5 block text-sm font-medium text-slate-300">
            Location
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 mt-1 -translate-y-1/2 text-slate-500" size={17} />
              <input
                className={`${fieldClass} pl-10`}
                placeholder="Street, landmark, or area"
                {...register('location', {
                  required: 'Location is required',
                  minLength: { value: 3, message: 'Location must contain at least 3 characters' },
                  maxLength: { value: 200, message: 'Location is too long' },
                })}
              />
            </div>
            {errors.location ? (
              <p className="mt-1 text-xs text-red-300">{errors.location.message}</p>
            ) : null}
          </label>

          <label className="mt-5 block text-sm font-medium text-slate-300">
            Road segment
            <input
              className={fieldClass}
              placeholder="Example: Riverside Road - East Bridge"
              {...register('roadSegment', {
                required: 'Road segment is required',
                minLength: { value: 3, message: 'Road segment must contain at least 3 characters' },
                maxLength: { value: 200, message: 'Road segment is too long' },
              })}
            />
            {errors.roadSegment ? (
              <p className="mt-1 text-xs text-red-300">{errors.roadSegment.message}</p>
            ) : null}
          </label>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-300">
              Latitude
              <input
                type="number"
                step="any"
                className={fieldClass}
                {...register('latitude', {
                  required: 'Latitude is required',
                  valueAsNumber: true,
                  min: { value: -90, message: 'Latitude must be between -90 and 90' },
                  max: { value: 90, message: 'Latitude must be between -90 and 90' },
                })}
              />
              {errors.latitude ? (
                <p className="mt-1 text-xs text-red-300">{errors.latitude.message}</p>
              ) : null}
            </label>
            <label className="text-sm font-medium text-slate-300">
              Longitude
              <input
                type="number"
                step="any"
                className={fieldClass}
                {...register('longitude', {
                  required: 'Longitude is required',
                  valueAsNumber: true,
                  min: { value: -180, message: 'Longitude must be between -180 and 180' },
                  max: { value: 180, message: 'Longitude must be between -180 and 180' },
                })}
              />
              {errors.longitude ? (
                <p className="mt-1 text-xs text-red-300">{errors.longitude.message}</p>
              ) : null}
            </label>
          </div>

          <label className="mt-5 block text-sm font-medium text-slate-300">
            Description
            <textarea
              className={`${fieldClass} min-h-32 resize-y`}
              placeholder="Describe the hazard and any immediate safety risks"
              {...register('description', {
                required: 'Description is required',
                minLength: { value: 10, message: 'Description must contain at least 10 characters' },
                maxLength: { value: 1000, message: 'Description is too long' },
              })}
            />
            {errors.description ? (
              <p className="mt-1 text-xs text-red-300">{errors.description.message}</p>
            ) : null}
          </label>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button variant="secondary" type="button" className="flex-1">
              <Camera size={17} />
              Attach photo
            </Button>
            <Button type="submit" className="flex-1">
              <Send size={17} />
              Submit report
            </Button>
          </div>
          {submitMessage ? (
            <p className={`mt-4 text-sm ${submitError ? 'text-red-300' : 'text-emerald-300'}`}>
              {submitMessage}
            </p>
          ) : null}
        </form>

        <aside className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="font-semibold text-white">Reporting guidance</h2>
          <ul className="mt-4 space-y-4 text-sm text-slate-400">
            <li className="flex gap-3"><span className="text-cyan-300">01</span>Do not enter dangerous flood areas.</li>
            <li className="flex gap-3"><span className="text-cyan-300">02</span>Provide a recognizable landmark.</li>
            <li className="flex gap-3"><span className="text-cyan-300">03</span>Add photos only when it is safe.</li>
            <li className="flex gap-3"><span className="text-cyan-300">04</span>Use Critical only for immediate danger.</li>
          </ul>
        </aside>
      </div>
    </>
  )
}
