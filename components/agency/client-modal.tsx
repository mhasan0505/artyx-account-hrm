'use client'

import { useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createAgencyClient } from '@/lib/actions/agency-clients'
import { toast } from 'sonner'
import { Building2, Loader2, Plus, Upload, UserPlus, X } from 'lucide-react'

export function CreateClientModal({
  onClientCreated,
  trigger,
}: {
  onClientCreated?: () => void
  trigger?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    whatsapp: '',
    website: '',
    logoUrl: '',
    address: '',
    city: 'Dhaka',
    country: 'Bangladesh',
    taxId: '',
    clientType: 'PROJECT_BASED' as 'PROJECT_BASED' | 'RETAINER' | 'HOURLY_CONSULTING' | 'HYBRID',
    openingBalance: '0',
    notes: '',
  })

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please upload a PNG, JPG, WEBP, SVG, or GIF image')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo file size must be 5MB or smaller')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    try {
      setUploadingLogo(true)
      const body = new FormData()
      body.append('file', file)
      const res = await fetch('/api/clients/upload-logo', {
        method: 'POST',
        body,
      })
      const json = (await res.json()) as { success?: boolean; url?: string; error?: string }
      if (!res.ok || !json.success || !json.url) {
        throw new Error(json.error || 'Failed to upload logo')
      }
      setFormData(prev => ({ ...prev, logoUrl: json.url || '' }))
      toast.success('Client logo uploaded')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload logo')
    } finally {
      setUploadingLogo(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleRemoveLogo() {
    setFormData(prev => ({ ...prev, logoUrl: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.companyName.trim() || !formData.contactPerson.trim()) {
      toast.error('Company Name and Contact Person are required')
      return
    }

    try {
      setLoading(true)
      const res = await createAgencyClient({
        ...formData,
        openingBalance: parseFloat(formData.openingBalance) || 0,
      })

      if (res.success) {
        toast.success(`Client ${res.client.companyName} created successfully!`)
        setOpen(false)
        setFormData({
          companyName: '',
          contactPerson: '',
          email: '',
          phone: '',
          whatsapp: '',
          website: '',
          logoUrl: '',
          address: '',
          city: 'Dhaka',
          country: 'Bangladesh',
          taxId: '',
          clientType: 'PROJECT_BASED',
          openingBalance: '0',
          notes: '',
        })
        onClientCreated?.()
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create client')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs">
            <Plus className="size-4 mr-1.5" />
            New Client
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-card border-border text-card-foreground max-h-[90vh] overflow-y-auto shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold text-foreground">
            <UserPlus className="size-5 text-primary" />
            Register New Agency Client
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Client Logo Upload */}
          <div className="flex items-center gap-4 rounded-xl border border-border bg-muted/30 p-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingLogo}
              className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-background text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary disabled:opacity-60"
              aria-label="Upload client logo"
            >
              {uploadingLogo ? (
                <Loader2 className="size-5 animate-spin text-primary" />
              ) : formData.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={formData.logoUrl}
                  alt="Client logo preview"
                  className="size-full object-contain p-1"
                />
              ) : (
                <Building2 className="size-6" />
              )}
            </button>

            <div className="flex-1 min-w-0 space-y-1">
              <Label className="text-xs text-foreground font-medium block">
                Client Logo <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <p className="text-[11px] text-muted-foreground">
                PNG, JPG, WEBP, SVG, or GIF — max 5MB. Shown on directory cards and client profile.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploadingLogo}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 px-2.5 text-xs border-border text-foreground hover:bg-muted"
                >
                  <Upload className="size-3.5 mr-1.5" />
                  {formData.logoUrl ? 'Change Logo' : 'Upload Logo'}
                </Button>
                {formData.logoUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={uploadingLogo}
                    onClick={handleRemoveLogo}
                    className="h-7 px-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                  >
                    <X className="size-3.5 mr-1" />
                    Remove
                  </Button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                onChange={handleLogoChange}
                className="hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">
                Company / Brand Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                required
                placeholder="e.g. NextGen Retail Ltd"
                value={formData.companyName}
                onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">
                Primary Contact Person <span className="text-rose-500">*</span>
              </Label>
              <Input
                required
                placeholder="e.g. Rafiqul Islam (CEO)"
                value={formData.contactPerson}
                onChange={e => setFormData({ ...formData, contactPerson: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Email Address</Label>
              <Input
                type="email"
                placeholder="client@company.com"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Phone Number</Label>
              <Input
                placeholder="+880 1711 000000"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">WhatsApp / Telegram</Label>
              <Input
                placeholder="+880 1711 000000"
                value={formData.whatsapp}
                onChange={e => setFormData({ ...formData, whatsapp: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Client Website</Label>
              <Input
                placeholder="https://company.com"
                value={formData.website}
                onChange={e => setFormData({ ...formData, website: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Client Engagement Model</Label>
              <Select
                value={formData.clientType}
                onValueChange={(val: any) => setFormData({ ...formData, clientType: val })}
              >
                <SelectTrigger className="bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-card-foreground">
                  <SelectItem value="PROJECT_BASED">Project-Based (Fixed Software / Branding)</SelectItem>
                  <SelectItem value="RETAINER">Monthly Retainer (Marketing / SEO)</SelectItem>
                  <SelectItem value="HYBRID">Hybrid (Retainer + Custom Dev)</SelectItem>
                  <SelectItem value="HOURLY_CONSULTING">Hourly Consulting</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Opening Receivable Balance (৳)</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={formData.openingBalance}
                onChange={e => setFormData({ ...formData, openingBalance: e.target.value })}
                className="bg-background border-border text-foreground font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Tax ID / BIN / Trade License</Label>
              <Input
                placeholder="BIN-123456789"
                value={formData.taxId}
                onChange={e => setFormData({ ...formData, taxId: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">City / Location</Label>
              <Input
                placeholder="Gulshan, Dhaka"
                value={formData.city}
                onChange={e => setFormData({ ...formData, city: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-medium">Billing Address</Label>
            <Input
              placeholder="Road 11, Banani, Dhaka-1213"
              value={formData.address}
              onChange={e => setFormData({ ...formData, address: e.target.value })}
              className="bg-background border-border text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-medium">Notes & Briefing</Label>
            <Textarea
              placeholder="Specific client requirements, billing cycles, or special terms..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="bg-background border-border text-foreground min-h-[80px]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-border text-foreground hover:bg-muted"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || uploadingLogo}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs"
            >
              {loading ? 'Creating...' : uploadingLogo ? 'Uploading logo...' : 'Create Client'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
