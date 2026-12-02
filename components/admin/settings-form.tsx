"use client";

import React, { useState } from "react";
import { updateSiteSettings } from "@/actions/settings";
import { SITE_CONFIG } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Save, CheckCircle2, AlertCircle } from "lucide-react";

interface SettingsFormProps {
  initialSettings: Record<string, string>;
}

export function SettingsForm({ initialSettings }: SettingsFormProps) {
  const [settings, setSettings] = useState<Record<string, string>>({
    agency_name: initialSettings.agency_name || SITE_CONFIG.name,
    agency_tagline: initialSettings.agency_tagline || SITE_CONFIG.tagline,
    agency_description:
      initialSettings.agency_description || SITE_CONFIG.description,
    contact_email: initialSettings.contact_email || SITE_CONFIG.contact.email,
    contact_phone: initialSettings.contact_phone || SITE_CONFIG.contact.phone,
    contact_whatsapp:
      initialSettings.contact_whatsapp || SITE_CONFIG.contact.whatsapp,
    location_address:
      initialSettings.location_address || "Remote-First Digital Studio",
    location_city: initialSettings.location_city || "Global",
    location_country: initialSettings.location_country || "Worldwide",
    social_instagram:
      initialSettings.social_instagram || SITE_CONFIG.socials.instagram,
    social_linkedin:
      initialSettings.social_linkedin || SITE_CONFIG.socials.linkedin,
    social_twitter: initialSettings.social_twitter || SITE_CONFIG.socials.twitter,
    social_github: initialSettings.social_github || SITE_CONFIG.socials.github,
    seo_default_title:
      initialSettings.seo_default_title ||
      `${SITE_CONFIG.name} | ${SITE_CONFIG.tagline}`,
    seo_default_description:
      initialSettings.seo_default_description || SITE_CONFIG.description,
    analytics_ga_id: initialSettings.analytics_ga_id || "",
    analytics_gsc_token: initialSettings.analytics_gsc_token || "",
  });

  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (key: string, val: string) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotification(null);
    setError(null);

    try {
      await updateSiteSettings(settings);
      setNotification("Global site settings updated and cache revalidated.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to update settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-20 md:pb-8">
      {notification && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Studio Identity */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Brand Identity</CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="set-name">Company Name</Label>
              <Input
                id="set-name"
                type="text"
                value={settings.agency_name}
                onChange={(e) => handleChange("agency_name", e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="set-tagline">Tagline</Label>
              <Input
                id="set-tagline"
                type="text"
                value={settings.agency_tagline}
                onChange={(e) => handleChange("agency_tagline", e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="set-desc">Description</Label>
            <Textarea
              id="set-desc"
              rows={3}
              value={settings.agency_description}
              onChange={(e) => handleChange("agency_description", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* 2. Contact Channels */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Contact Details</CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="set-email">Public Email</Label>
              <Input
                id="set-email"
                type="email"
                value={settings.contact_email}
                onChange={(e) => handleChange("contact_email", e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="set-phone">Phone</Label>
              <Input
                id="set-phone"
                type="text"
                value={settings.contact_phone}
                onChange={(e) => handleChange("contact_phone", e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="set-whatsapp">WhatsApp</Label>
              <Input
                id="set-whatsapp"
                type="text"
                value={settings.contact_whatsapp}
                onChange={(e) => handleChange("contact_whatsapp", e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="set-city">City / Region</Label>
              <Input
                id="set-city"
                type="text"
                value={settings.location_city}
                onChange={(e) => handleChange("location_city", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Social Links */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Social Links</CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="set-ig">Instagram URL</Label>
            <Input
              id="set-ig"
              type="url"
              value={settings.social_instagram}
              onChange={(e) => handleChange("social_instagram", e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="set-li">LinkedIn URL</Label>
            <Input
              id="set-li"
              type="url"
              value={settings.social_linkedin}
              onChange={(e) => handleChange("social_linkedin", e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="set-x">X / Twitter URL</Label>
            <Input
              id="set-x"
              type="url"
              value={settings.social_twitter}
              onChange={(e) => handleChange("social_twitter", e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="set-gh">GitHub URL</Label>
            <Input
              id="set-gh"
              type="url"
              value={settings.social_github}
              onChange={(e) => handleChange("social_github", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* 4. SEO & Analytics */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Default SEO &amp; Analytics</CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="set-seo-title">Default Meta Title</Label>
              <Input
                id="set-seo-title"
                type="text"
                value={settings.seo_default_title}
                onChange={(e) => handleChange("seo_default_title", e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="set-ga">Google Analytics ID</Label>
              <Input
                id="set-ga"
                type="text"
                value={settings.analytics_ga_id}
                onChange={(e) => handleChange("analytics_ga_id", e.target.value)}
                placeholder="G-XXXXXXXXXX"
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="set-seo-desc">Default Meta Description</Label>
            <Textarea
              id="set-seo-desc"
              rows={2}
              value={settings.seo_default_description}
              onChange={(e) =>
                handleChange("seo_default_description", e.target.value)
              }
            />
          </div>

          <div>
            <Label htmlFor="set-gsc">Google Search Console Verification</Label>
            <Input
              id="set-gsc"
              type="text"
              value={settings.analytics_gsc_token}
              onChange={(e) => handleChange("analytics_gsc_token", e.target.value)}
              placeholder="google-site-verification=..."
              className="font-mono"
            />
          </div>
        </CardContent>
      </Card>

      {/* Desktop Save Button */}
      <div className="hidden md:flex justify-end pt-2">
        <Button type="submit" variant="primary" size="default" disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save All Settings"}</span>
        </Button>
      </div>

      {/* Mobile Sticky Save Bar */}
      <div className="md:hidden fixed bottom-16 left-0 right-0 z-20 bg-white/95 backdrop-blur-md border-t border-[var(--border)] px-4 py-3 shadow-[0_-4px_16px_-4px_rgba(11,27,77,0.1)]">
        <Button
          type="submit"
          variant="primary"
          size="default"
          disabled={saving}
          className="w-full gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </Button>
      </div>
    </form>
  );
}
