"use client";

import { WordmarkShader } from "@/components/layout/wordmark-shader";
import { useState } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  MessageSquare,
  HelpCircle,
  Users,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { T, useT } from "@/components/t";
import { siteFonts } from "@/lib/fonts";
import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/utils";

const contactMethods = [
  {
    icon: Mail,
    title: "Email",
    description: "Send us an email anytime",
    value: "support@trainingsuite.com",
    href: "mailto:support@trainingsuite.com",
  },
  {
    icon: Phone,
    title: "Phone",
    description: "Mon-Fri from 9am to 5pm",
    value: "+1 (555) 123-4567",
    href: "tel:+15551234567",
  },
  {
    icon: MapPin,
    title: "Office",
    description: "Visit our headquarters",
    value: "123 Learning Street, Education City, EC 12345",
    href: "#",
  },
];

const supportCategories = [
  { value: "general", label: "General Inquiry" },
  { value: "technical", label: "Technical Support" },
  { value: "billing", label: "Billing & Payments" },
  { value: "courses", label: "Course Content" },
  { value: "partnership", label: "Partnership Inquiry" },
  { value: "other", label: "Other" },
];

export default function ContactPage() {
  const { toast } = useToast();
  const { t } = useT();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    category: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiClient.post("/contact", {
        name: formData.name.trim(),
        email: formData.email.trim(),
        category: formData.category,
        subject: formData.subject.trim(),
        message: formData.message.trim(),
      });
      toast({
        title: t("Message sent!"),
        description: t("We'll get back to you as soon as possible."),
        variant: "success",
      });
      setFormData({
        name: "",
        email: "",
        category: "",
        subject: "",
        message: "",
      });
    } catch (err) {
      toast({
        title: t("Could not send message"),
        description: getErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`${siteFonts} dash min-h-screen bg-[#F1F5FB]`}>
      <section className="bg-[#00329C] text-white">
        <div className="site-wrap py-12 lg:py-20">
          <WordmarkShader as="h1" text={t("Contact Us")} className="display text-[clamp(44px,6vw,88px)] !leading-none text-white" />
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-white lg:text-xl">
            <T>Have a question or need help? We&apos;re here for you. Reach out to our team and we&apos;ll get back to you as soon as possible.</T>
          </p>
        </div>
      </section>

      <section className="site-wrap pt-12 lg:pt-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {contactMethods.map((method) => (
              <Card key={method.title} className="border-[#0B1A44]/10 rounded-xl shadow-sm">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 shrink-0 rounded-lg bg-[#F1F5FB] flex items-center justify-center">
                      <method.icon className="h-6 w-6 text-[#0052CC]" />
                    </div>
                    <div>
                      <h3 className="font-sans font-semibold text-[#0B1A44]">{t(method.title)}</h3>
                      <p className="font-sans text-sm text-[#3D4A68] mb-2">
                        {t(method.description)}
                      </p>
                      <a
                        href={method.href}
                        className="font-sans text-[#0052CC] hover:underline text-sm font-medium"
                      >
                        {method.value}
                      </a>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
      </section>

      <section className="site-wrap py-12 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
            <div className="dash-panel rounded-2xl bg-white p-6 lg:p-8">
              <h2 className="display mb-2 text-[28px] text-[#0B1A44]"><T>Send us a message</T></h2>
              <p className="font-sans text-[#3D4A68] mb-8">
                <T>Fill out the form below and we&apos;ll respond within 24-48 hours.</T>
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name"><T>Full Name</T> *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder={t("Daniel Moreau")}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email"><T>Email Address</T> *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="daniel@example.com"
                      required
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category"><T>Category</T> *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) =>
                        setFormData({ ...formData, category: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={t("Select category")} />
                      </SelectTrigger>
                      <SelectContent>
                        {supportCategories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {t(cat.label)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subject"><T>Subject</T> *</Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                      placeholder={t("How can we help?")}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message"><T>Message</T> *</Label>
                  <Textarea
                    id="message"
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    placeholder={t("Tell us more about your inquiry...")}
                    rows={6}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full sm:w-auto rounded-lg h-11 px-8 bg-[#0052CC] hover:bg-[#003D99] text-white font-bold"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      <T>Sending...</T>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      <T>Send Message</T>
                    </>
                  )}
                </Button>
              </form>
            </div>

            <div>
              <h2 className="display mb-2 text-[28px] text-[#0B1A44]"><T>Quick Help</T></h2>
              <p className="font-sans text-[#3D4A68] mb-8">
                <T>Find answers to common questions or explore our resources.</T>
              </p>

              <div className="space-y-4">
                <Card className="border-[#0B1A44]/10 rounded-xl shadow-sm">
                  <CardContent className="py-4">
                    <Link
                      href="/faq"
                      className="flex items-center gap-4 hover:opacity-80 transition-opacity"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-lg bg-[#0052CC]/10 flex items-center justify-center">
                        <HelpCircle className="h-5 w-5 text-[#0052CC]" />
                      </div>
                      <div>
                        <h3 className="font-semibold"><T>Frequently Asked Questions</T></h3>
                        <p className="text-sm text-muted-foreground">
                          <T>Find answers to common questions</T>
                        </p>
                      </div>
                    </Link>
                  </CardContent>
                </Card>

                <Card className="border-[#0B1A44]/10 rounded-xl shadow-sm">
                  <CardContent className="py-4">
                    <Link
                      href="/courses"
                      className="flex items-center gap-4 hover:opacity-80 transition-opacity"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-lg bg-[#0052CC]/10 flex items-center justify-center">
                        <MessageSquare className="h-5 w-5 text-[#0052CC]" />
                      </div>
                      <div>
                        <h3 className="font-semibold"><T>Browse Courses</T></h3>
                        <p className="text-sm text-muted-foreground">
                          <T>Explore our course catalog</T>
                        </p>
                      </div>
                    </Link>
                  </CardContent>
                </Card>

                <Card className="border-[#0B1A44]/10 rounded-xl shadow-sm">
                  <CardContent className="py-4">
                    <Link
                      href="/about"
                      className="flex items-center gap-4 hover:opacity-80 transition-opacity"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-lg bg-[#0052CC]/10 flex items-center justify-center">
                        <Users className="h-5 w-5 text-[#0052CC]" />
                      </div>
                      <div>
                        <h3 className="font-semibold"><T>About Us</T></h3>
                        <p className="text-sm text-muted-foreground">
                          <T>Learn more about our mission</T>
                        </p>
                      </div>
                    </Link>
                  </CardContent>
                </Card>
              </div>

              <Card className="mt-8 border-[#0B1A44]/10 rounded-xl shadow-sm">
                <CardHeader>
                  <CardTitle className="font-sans text-lg font-bold text-[#0B1A44]"><T>Business Hours</T></CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="font-sans space-y-2 text-sm text-[#3D4A68]">
                    <div className="flex justify-between">
                      <span><T>Monday - Friday</T></span>
                      <span>9:00 AM - 6:00 PM EST</span>
                    </div>
                    <div className="flex justify-between">
                      <span><T>Saturday</T></span>
                      <span>10:00 AM - 4:00 PM EST</span>
                    </div>
                    <div className="flex justify-between">
                      <span><T>Sunday</T></span>
                      <span><T>Closed</T></span>
                    </div>
                  </div>
                  <p className="font-sans text-xs text-[#5A6780] mt-4">
                    <T>* Response times may vary during holidays</T>
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
      </section>
    </div>
  );
}
