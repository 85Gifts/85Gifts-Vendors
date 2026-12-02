"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Calendar, Clock, MapPin, ArrowLeft, Save, Plus, Trash2, Image, Tag, ArrowRight, ChevronLeft, Upload, X, Info } from "lucide-react"
import { useToast } from "../ui/use-toast"
import { Button } from "@/components/ui/button"
import { uploadImageToCloudinary, validateImageFile } from "@/lib/cloudinary"
import { config } from "../../config"
import Cookies from "js-cookie"
import { useCategories } from "@/hooks/useCategories"

type EventFormValues = {
  title: string
  category: string
  date: string
  time: string
  location: string
  price: string
  capacity: string
  emoji: string
  description: string
  organiserName: string
  endDate: string
  endTime: string
  salesStartDate: string
  salesStartTime: string
  salesEndDate: string
  salesEndTime: string
  venue: string
  address: string
  city: string
  state: string
  country: string
  coverImageUrl: string
  tags: string
}

type Tier = {
  name: string
  description: string
  price: string
  capacity: string
  type: "general" | "vip" | "vvip"
}

type EventFormProps = {
  mode?: "create" | "edit"
  eventId?: string
  initialValues?: Partial<EventFormValues>
  initialTiers?: Tier[]
}

const emptyTier: Tier = { name: "", description: "", price: "", capacity: "", type: "general" }

const defaultValues: EventFormValues = {
  title: "",
  category: "",
  date: "",
  time: "",
  location: "",
  price: "",
  capacity: "",
  emoji: "",
  description: "",
  organiserName: "",
  endDate: "",
  endTime: "",
  salesStartDate: "",
  salesStartTime: "",
  salesEndDate: "",
  salesEndTime: "",
  venue: "",
  address: "",
  city: "",
  state: "",
  country: "",
  coverImageUrl: "",
  tags: "",
}

type EventDraft = {
  version: 1
  currentStep: number
  values: EventFormValues
  tiers: Tier[]
}

function draftStorageKey(): string {
  const vendorId = Cookies.get("vendorId") || "anon"
  return `event-draft:${vendorId}`
}

function isPristine(step: number, formValues: EventFormValues, formTiers: Tier[]): boolean {
  if (step !== 1) return false
  const valuesMatch = (Object.keys(defaultValues) as (keyof EventFormValues)[]).every(
    (key) => formValues[key] === defaultValues[key]
  )
  if (!valuesMatch) return false
  if (formTiers.length !== 1) return false
  return (Object.keys(emptyTier) as (keyof Tier)[]).every(
    (key) => formTiers[0][key] === emptyTier[key]
  )
}

function sanitizeTier(tier: Partial<Tier> | null | undefined): Tier {
  const type = tier?.type === "vip" || tier?.type === "vvip" || tier?.type === "general" ? tier.type : "general"
  return {
    name: typeof tier?.name === "string" ? tier.name : "",
    description: typeof tier?.description === "string" ? tier.description : "",
    price: typeof tier?.price === "string" ? tier.price : "",
    capacity: typeof tier?.capacity === "string" ? tier.capacity : "",
    type,
  }
}

function readDraft(): EventDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(draftStorageKey())
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<EventDraft>
    if (parsed.version !== 1 || !parsed.values || !Array.isArray(parsed.tiers)) return null
    const step = Number(parsed.currentStep)
    if (!Number.isInteger(step) || step < 1 || step > 5) return null
    const values = { ...defaultValues }
    for (const key of Object.keys(defaultValues) as (keyof EventFormValues)[]) {
      const incoming = parsed.values[key]
      if (typeof incoming === "string") values[key] = incoming
    }
    const tiers = parsed.tiers.map((tier) => sanitizeTier(tier))
    return {
      version: 1,
      currentStep: step,
      values,
      tiers: tiers.length > 0 ? tiers : [{ ...emptyTier }],
    }
  } catch {
    return null
  }
}

function writeDraft(draft: Omit<EventDraft, "version">): void {
  const payload: EventDraft = { version: 1, ...draft }
  localStorage.setItem(draftStorageKey(), JSON.stringify(payload))
}

function clearDraft(): void {
  localStorage.removeItem(draftStorageKey())
}

const steps = [
  { number: 1, title: "Basic Info", description: "Event details and timing" },
  { number: 2, title: "Location", description: "Where it happens" },
  { number: 3, title: "Ticket Tiers", description: "Add tiers with price and capacity" },
  { number: 4, title: "Sales Period", description: "When tickets go on sale" },
  { number: 5, title: "Branding & Details", description: "Look and description" },
]

export default function EventForm(props: EventFormProps = {}): React.ReactElement {
  const router = useRouter()
  const { toast } = useToast()
  const [currentStep, setCurrentStep] = useState(1)
  const [showFreeEventModal, setShowFreeEventModal] = useState(false)
  
  // Initialize state with props if available, otherwise use defaults
  const [values, setValues] = useState<EventFormValues>(() => {
    if (props.initialValues && Object.keys(props.initialValues).length > 0) {
      return { ...defaultValues, ...props.initialValues }
    }
    return defaultValues
  })
  
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategories("event")
  const categoryOptions = useMemo(() => {
    const names = categories.map((category) => category.name)
    if (values.category && !names.includes(values.category)) {
      return [values.category, ...names]
    }
    return names
  }, [categories, values.category])

  const [tiers, setTiers] = useState<Tier[]>(() => {
    if (props.initialTiers && props.initialTiers.length > 0) {
      return props.initialTiers
    }
    return [{ ...emptyTier }]
  })
  
  const [submitting, setSubmitting] = useState(false)
  const [uploadingCoverImage, setUploadingCoverImage] = useState(false)
  const [draftHydrated, setDraftHydrated] = useState(props.mode === "edit")
  const [hasDraft, setHasDraft] = useState(false)
  const draftClearedRef = useRef(false)
  const isCreate = props.mode !== "edit"

  // Update values when props change (for edit mode when data loads asynchronously)
  useEffect(() => {
    if (props.initialValues && Object.keys(props.initialValues).length > 0) {
      setValues((prev) => {
        // Only update if values actually changed
        const hasChanges = Object.keys(props.initialValues!).some(
          key => prev[key as keyof EventFormValues] !== props.initialValues![key as keyof EventFormValues]
        )
        if (hasChanges) {
          return { ...prev, ...props.initialValues }
        }
        return prev
      })
    }
  }, [props.initialValues])

  useEffect(() => {
    if (props.initialTiers && props.initialTiers.length > 0) {
      setTiers(props.initialTiers)
    }
  }, [props.initialTiers])

  useEffect(() => {
    if (!isCreate) return
    const draft = readDraft()
    if (draft) {
      setValues(draft.values)
      setTiers(draft.tiers)
      setCurrentStep(draft.currentStep)
      setHasDraft(true)
    }
    setDraftHydrated(true)
  }, [isCreate])

  useEffect(() => {
    if (!isCreate || !draftHydrated || draftClearedRef.current) return
    const handle = window.setTimeout(() => {
      if (draftClearedRef.current) return
      if (isPristine(currentStep, values, tiers)) {
        clearDraft()
        setHasDraft(false)
        return
      }
      writeDraft({ currentStep, values, tiers })
      setHasDraft(true)
    }, 300)
    return () => window.clearTimeout(handle)
  }, [isCreate, draftHydrated, currentStep, values, tiers])

  // Validation for each step (step 4 optional when event is free — step 4 is skipped)
  const isFreeEvent = tiers.length > 0 && tiers.every((t) => t.price === "0" || Number(t.price) === 0)
  const stepValidation = useMemo(() => {
    return {
      1: Boolean(values.title && values.category && values.date && values.time && values.organiserName && values.endDate && values.endTime),
      2: Boolean(
        values.location &&
        values.venue &&
        (values.location === "virtual" || (values.city && values.country))
      ),
      3: Boolean(tiers.length > 0 && tiers.every((t) => t.name && t.price !== "" && t.capacity !== "" && t.type)),
      4: Boolean(values.salesStartDate && values.salesEndDate) || isFreeEvent,
      5: true,
    }
  }, [values, tiers, isFreeEvent])

  const isValid = useMemo(() => {
    return Object.values(stepValidation).every(valid => valid)
  }, [stepValidation])

  const handleChange =
    (field: keyof EventFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setValues((prev) => ({ ...prev, [field]: e.target.value }))
    }

  const addTier = () => {
    setTiers((prev) => [...prev, { name: "", description: "", price: "", capacity: "", type: "general" }])
  }

  const updateTier = (index: number, field: keyof Tier, value: string) => {
    setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, [field]: value } : t)))
  }

  const removeTier = (index: number) => {
    setTiers((prev) => prev.filter((_, i) => i !== index))
  }

  const handleCoverImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const validationError = validateImageFile(file, 20)
    if (validationError) {
      toast({ title: "Invalid image", description: validationError, variant: "destructive" })
      e.target.value = ""
      return
    }
    setUploadingCoverImage(true)
    try {
      const url = await uploadImageToCloudinary(file)
      setValues((prev) => ({ ...prev, coverImageUrl: url }))
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Failed to upload cover image",
        variant: "destructive",
      })
    } finally {
      setUploadingCoverImage(false)
      e.target.value = ""
    }
  }

  const clearCoverImage = () => {
    setValues((prev) => ({ ...prev, coverImageUrl: "" }))
  }

  const toIso = (d: string, t: string) => {
    if (!d || !t) return ""
    const iso = new Date(`${d}T${t}`).toISOString()
    return iso
  }

  const handleNext = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault()
    e?.stopPropagation()
    if (currentStep < 5) {
      // Step 3 is Ticket Tiers; if all tier prices are 0, show free event warning
      if (currentStep === 3 && tiers.length > 0 && tiers.every((t) => t.price === "0" || Number(t.price) === 0)) {
        setShowFreeEventModal(true)
        return
      }
      setCurrentStep(currentStep + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const confirmFreeEventContinue = () => {
    setShowFreeEventModal(false)
    if (currentStep === 3) {
      // Skip sales period (step 4) for free events
      setCurrentStep(5)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      // From step 5 (tiers), skip back over sales period (step 4) if free event
      const nextStep = currentStep === 5 && isFreeEvent ? 3 : currentStep - 1
      setCurrentStep(nextStep)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    // Prevent Enter key from submitting the form unless it's from the submit button
    if (e.key === 'Enter' && e.target instanceof HTMLElement) {
      // Only allow Enter to submit if it's coming from the submit button
      if (e.target.tagName !== 'BUTTON' || e.target.getAttribute('type') !== 'submit') {
        e.preventDefault()
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Check if this was triggered by the submit button
    const target = e.target as HTMLElement
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null
    
    // Only submit if we're on the final step (step 5) AND it was triggered by the submit button
    if (currentStep !== 5) {
      // If not on step 5, just prevent submission - don't call handleNext here
      // as the Next button should handle navigation
      return
    }
    
    // Additional check: ensure it's actually the submit button
    if (submitter && submitter.getAttribute('type') !== 'submit') {
      return
    }
    
    if (!isValid) return
    try {
      setSubmitting(true)

      const payload = {
        name: values.title,
        description: values.description,
        organiserName: values.organiserName,
        startAt: toIso(values.date, values.time),
        endAt: toIso(values.endDate, values.endTime),
        salesPeriod: {
          start: toIso(values.salesStartDate, values.salesStartTime || "00:00"),
          end: toIso(values.salesEndDate, values.salesEndTime || "23:59"),
        },
        location: {
          venue: values.venue,
          address: values.address,
          city: values.city,
          state: values.state,
          country: values.country,
        },
        category: values.category,
        tags: values.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        coverImageUrl: values.coverImageUrl || undefined,
        tiers: tiers.map((t) => ({
          name: t.name,
          description: t.description,
          price: Number(t.price || 0),
          capacity: Number(t.capacity || 0),
          type: t.type,
        })),
      }

      const isEdit = props.mode === "edit" && props.eventId
      const url = isEdit
        ? `/api/events/${props.eventId}`
        : `/api/events`
      const method = isEdit ? "PUT" : "POST"

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        credentials: "include",
      })
      if (!res.ok) {
        const errorData: any = await res.json().catch(() => ({}))
        throw new Error(
          errorData?.error?.message || 
          errorData?.message || 
          errorData?.error || 
          `Failed to ${isEdit ? "update" : "create"} event`
        )
      }
      if (!isEdit) {
        draftClearedRef.current = true
        clearDraft()
        setHasDraft(false)
      }
      toast({
        title: isEdit ? "Event updated" : "Event scheduled",
        description: isEdit
          ? `${values.title} has been updated successfully.`
          : `${values.title} has been created successfully.`,
        variant: "success",
      })
      router.push("/dashboard")
    } catch (err: any) {
      toast({
        title: "Failed to schedule event",
        description: err?.message || "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const discardDraft = () => {
    draftClearedRef.current = false
    clearDraft()
    setValues(defaultValues)
    setTiers([{ ...emptyTier }])
    setCurrentStep(1)
    setHasDraft(false)
    toast({
      title: "Draft discarded",
      description: "You can start a new event from the beginning.",
    })
  }

  if (isCreate && !draftHydrated) {
    return <div className="min-h-screen bg-background" />
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground dark:hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          {isCreate && hasDraft && (
            <button
              type="button"
              onClick={discardDraft}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Discard draft
            </button>
          )}
        </div>

        <div className="bg-card rounded-xl shadow-sm border dark:border-border overflow-hidden">
          <div className="px-6 py-5 border-b dark:border-border">
            <h1 className="text-xl sm:text-2xl font-bold dark:text-white">
              {props.mode === "edit" ? "Edit Event" : "Schedule New Event"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {props.mode === "edit" 
                ? "Update your event details below." 
                : hasDraft
                ? "Your progress is saved on this device. Leave and come back to continue."
                : "Create an experience that matches your brand's vibe."}
            </p>
          </div>

          {/* Step Indicator */}
          <div className="px-6 py-4 border-b dark:border-border bg-muted/50">
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <React.Fragment key={step.number}>
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                        currentStep === step.number
                          ? "bg-primary text-primary-foreground"
                          : currentStep > step.number
                          ? "bg-primary/15 text-primary"
                          : "bg-muted dark:bg-muted text-muted-foreground"
                      }`}
                    >
                      {step.number}
                    </div>
                    <div className="mt-2 text-center hidden sm:block">
                      <p className={`text-xs font-medium ${currentStep === step.number ? "text-primary" : "text-muted-foreground"}`}>
                        {step.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-2 ${
                        currentStep > step.number ? "bg-primary" : "bg-muted dark:bg-muted"
                      }`}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="p-6 space-y-8">
            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground dark:text-white">Basic Information</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Event title</label>
                    <input
                      type="text"
                      value={values.title}
                      onChange={handleChange("title")}
                      placeholder="e.g., Holiday Pop-Up Experience"
                      className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">Keep it short and descriptive.</p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Organiser name</label>
                    <input
                      type="text"
                      value={values.organiserName}
                      onChange={handleChange("organiserName")}
                      placeholder="e.g., Naija Events Pro"
                      className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Experience type</label>
                    <select
                      value={values.category}
                      onChange={handleChange("category")}
                      disabled={categoriesLoading}
                      className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                    >
                      <option value="">
                        {categoriesLoading ? "Loading categories..." : "Select type"}
                      </option>
                      {categoryOptions.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    {!categoriesLoading && categoryOptions.length === 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        No event categories yet. An admin needs to create them.
                      </p>
                    )}
                    {categoriesError && (
                      <p className="mt-1 text-xs text-destructive">{categoriesError}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-2 dark:text-foreground">Event Start</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Date</label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="date"
                            value={values.date}
                            onChange={handleChange("date")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Time</label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="time"
                            value={values.time}
                            onChange={handleChange("time")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-2 dark:text-foreground">Event End</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Date</label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="date"
                            value={values.endDate}
                            onChange={handleChange("endDate")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Time</label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="time"
                            value={values.endTime}
                            onChange={handleChange("endTime")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Step 2: Location */}
            {currentStep === 2 && (
              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground dark:text-white">Location Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Location</label>
                    <select
                      value={values.location}
                      onChange={handleChange("location")}
                      className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                    >
                      <option value="">Select location type</option>
                      <option value="physical">Physical</option>
                      <option value="virtual">Virtual</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Venue</label>
                    <input
                      type="text"
                      value={values.venue}
                      onChange={handleChange("venue")}
                      placeholder={values.location === "virtual" ? "E.g Google Meet, Skype, Zoom, etc" : "e.g., Tafawa Balewa Square"}
                      className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                    />
                  </div>
                  {values.location === "physical" && (
                    <>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium mb-1 dark:text-foreground">Address</label>
                        <input
                          type="text"
                          value={values.address}
                          onChange={handleChange("address")}
                          placeholder="Street address"
                          className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-foreground">City</label>
                        <input
                          type="text"
                          value={values.city}
                          onChange={handleChange("city")}
                          placeholder="e.g., Lagos"
                          className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 dark:text-foreground">State</label>
                        <input
                          type="text"
                          value={values.state}
                          onChange={handleChange("state")}
                          placeholder="e.g., Lagos"
                          className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium mb-1 dark:text-foreground">Country</label>
                        <input
                          type="text"
                          value={values.country}
                          onChange={handleChange("country")}
                          placeholder="e.g., Nigeria"
                          className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                        />
                      </div>
                    </>
                  )}
                </div>
              </section>
            )}

            {/* Step 3: Ticket Tiers */}
            {currentStep === 3 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-foreground dark:text-white flex items-center gap-2">
                    Ticket Tiers
                    <span
                      className="inline-flex text-muted-foreground cursor-help"
                      title="For free events, set price to 0."
                    >
                      <Info className="w-4 h-4" />
                    </span>
                  </h2>
                    <Button
                      type="button"
                      onClick={addTier}
                      size="sm"
                      className="inline-flex items-center gap-2 text-sm"
                    >
                      <Plus className="w-4 h-4" />
                      Add tier
                    </Button>
                  </div>
                  <div className="space-y-4">
                    {tiers.map((tier, index) => (
                      <div key={index} className="border dark:border-border rounded-lg p-4 bg-muted/50">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-1 dark:text-foreground">Name</label>
                            <input
                              type="text"
                              value={tier.name}
                              onChange={(e) => updateTier(index, "name", e.target.value)}
                              placeholder="Regular, VIP, VVIP"
                              className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1 dark:text-foreground">Type</label>
                            <select
                              value={tier.type}
                              onChange={(e) => updateTier(index, "type", e.target.value)}
                              className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                            >
                              <option value="general">general</option>
                              <option value="vip">vip</option>
                              <option value="vvip">vvip</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1 dark:text-foreground">Price</label>
                            <input
                              type="number"
                              min={0}
                              value={tier.price}
                              onChange={(e) => updateTier(index, "price", e.target.value)}
                              placeholder="Set price to 0 if event is free"
                              className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1 dark:text-foreground">Capacity</label>
                            <input
                              type="number"
                              min={0}
                              value={tier.capacity}
                              onChange={(e) => updateTier(index, "capacity", e.target.value)}
                              placeholder="0"
                              className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-sm font-medium mb-1 dark:text-foreground">Description</label>
                            <input
                              type="text"
                              value={tier.description}
                              onChange={(e) => updateTier(index, "description", e.target.value)}
                              placeholder="Short summary of this tier"
                              className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                            />
                          </div>
                        </div>
                        {tiers.length > 1 && (
                          <div className="mt-3 flex justify-end">
                            <button
                              type="button"
                              onClick={() => removeTier(index)}
                              className="inline-flex items-center gap-2 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 text-sm transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Remove tier
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
              </section>
            )}

            {/* Step 4: Sales Period */}
            {currentStep === 4 && (
              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground dark:text-white">Sales Period</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-2 dark:text-foreground">Sales Start</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Date</label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="date"
                            value={values.salesStartDate}
                            onChange={handleChange("salesStartDate")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Time (optional)</label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="time"
                            value={values.salesStartTime}
                            onChange={handleChange("salesStartTime")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-2 dark:text-foreground">Sales End</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Date</label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="date"
                            value={values.salesEndDate}
                            onChange={handleChange("salesEndDate")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Time (optional)</label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="time"
                            value={values.salesEndTime}
                            onChange={handleChange("salesEndTime")}
                            className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Step 5: Branding & Details */}
            {currentStep === 5 && (
              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground dark:text-white">Branding & Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Event icon / emoji</label>
                    <input
                      type="text"
                      maxLength={2}
                      value={values.emoji}
                      onChange={handleChange("emoji")}
                      placeholder="e.g., 🎄"
                      className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Cover image</label>
                    <label
                      htmlFor="event-cover-upload"
                      className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
                    >
                      <Upload className="w-5 h-5 mr-2 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {uploadingCoverImage ? "Uploading..." : "Click to upload cover image"}
                      </span>
                      <input
                        id="event-cover-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleCoverImageChange}
                        className="hidden"
                        disabled={uploadingCoverImage}
                      />
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">
                      JPG, PNG, GIF, WebP. Max 20MB.
                    </p>
                    {values.coverImageUrl && (
                      <div className="mt-3 relative inline-block">
                        <img
                          src={values.coverImageUrl}
                          alt="Cover preview"
                          className="h-32 w-auto object-cover rounded-lg border border-border dark:border-border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          onClick={clearCoverImage}
                          className="absolute top-1 right-1"
                          disabled={uploadingCoverImage}
                          aria-label="Remove cover image"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium mb-1 dark:text-foreground">Tags</label>
                    <div className="relative">
                      <Tag className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={values.tags}
                        onChange={handleChange("tags")}
                        placeholder="Comma-separated, e.g., afrobeat, concert, lagos"
                        className="w-full pl-9 pr-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Use commas to add multiple tags.</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 dark:text-foreground">Description</label>
                  <textarea
                    rows={4}
                    value={values.description}
                    onChange={handleChange("description")}
                    placeholder="What should attendees expect?"
                    className="w-full px-3 py-2 border border-border dark:bg-muted dark:text-white rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">Highlight the vibe, agenda, speakers, and special perks.</p>
                </div>
              </section>
            )}

            {/* Navigation Buttons */}
            <div className="pt-4 border-t dark:border-border flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div>
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-border dark:text-foreground rounded-lg hover:bg-muted dark:hover:bg-muted transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                )}
              </div>
              <div className="flex gap-3 sm:ml-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/dashboard")}
                >
                  Cancel
                </Button>
                {currentStep < 5 ? (
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      handleNext(e)
                    }}
                    disabled={!stepValidation[currentStep as keyof typeof stepValidation]}
                    className="flex items-center justify-center gap-2"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={!isValid || submitting}
                    className="flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {submitting ? "Saving..." : "Save Event"}
                  </Button>
                )}
              </div>
            </div>
          </form>

          {/* Free event warning modal */}
          {showFreeEventModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
              <div className="bg-white dark:bg-muted rounded-lg shadow-xl max-w-sm w-full p-6">
                <p className="text-foreground dark:text-white font-medium mb-6">
                  This is a free event?
                </p>
                <div className="flex gap-3 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowFreeEventModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={confirmFreeEventContinue}
                  >
                    Continue
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}