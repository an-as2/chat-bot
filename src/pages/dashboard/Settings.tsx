import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Bot, 
  Building, 
  Webhook, 
  Key, 
  Copy, 
  RefreshCw,
  Save,
  MessageSquare,
  Tags,
  MapPin,
  Clock,
  Phone,
  Code,
  ExternalLink,
  CheckCircle2
} from "lucide-react";
import { toast } from "sonner";
import { useTenant } from "@/hooks/useTenant";
import { supabase } from "@/integrations/supabase/client";
import { QuestionTypesManager } from "@/components/dashboard/QuestionTypesManager";

const Settings = () => {
  const { tenant, profile, loading: tenantLoading, updateTenant } = useTenant();
  const [tenantInfo, setTenantInfo] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    country: "السعودية",
    working_hours: "9:00 ص - 5:00 م",
    customer_service_phone: "",
  });
  const [botSettings, setBotSettings] = useState({
    bot_name: "",
    welcome_message: "",
  });
  const [webhook, setWebhook] = useState({
    webhook_url: "",
    api_token: "",
  });
  const [saving, setSaving] = useState(false);

  // Fetch API token separately (not included in safe view)
  const fetchApiToken = async (tenantId: string) => {
    const { data, error } = await supabase
      .from("tenants")
      .select("api_token")
      .eq("id", tenantId)
      .single();
    
    if (!error && data) {
      setWebhook(prev => ({ ...prev, api_token: data.api_token || "" }));
    }
  };

  useEffect(() => {
    if (tenant) {
      setTenantInfo({
        name: tenant.name || "",
        email: tenant.email || "",
        phone: tenant.phone || "",
        address: tenant.address || "",
        city: tenant.city || "",
        country: tenant.country || "السعودية",
        working_hours: tenant.working_hours || "9:00 ص - 5:00 م",
        customer_service_phone: tenant.customer_service_phone || "",
      });
      setBotSettings({
        bot_name: tenant.bot_name || "مساعد ذكي",
        welcome_message: tenant.welcome_message || "مرحباً! كيف يمكنني مساعدتك اليوم؟",
      });
      setWebhook(prev => ({
        ...prev,
        webhook_url: tenant.webhook_url || `${window.location.origin}/api/webhook/${tenant.id}`,
      }));
      // Fetch api_token separately since it's not in the safe view
      fetchApiToken(tenant.id);
    }
  }, [tenant]);

  const handleSaveTenant = async () => {
    setSaving(true);
    const { error } = await updateTenant(tenantInfo);
    setSaving(false);

    if (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    } else {
      toast.success("تم حفظ معلومات المستأجر بنجاح");
    }
  };

  const handleSaveBot = async () => {
    setSaving(true);
    const { error } = await updateTenant(botSettings);
    setSaving(false);

    if (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    } else {
      toast.success("تم حفظ إعدادات البوت بنجاح");
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`تم نسخ ${label}`);
  };

  const handleGenerateToken = async () => {
    if (!tenant) return;
    
    // Generate a proper 64-char hex token (32 random bytes = 64 hex chars)
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);
    const newToken = Array.from(randomBytes).map(b => b.toString(16).padStart(2, '0')).join('');
    
    setSaving(true);
    // Update directly on tenants table since api_token is not in the Tenant interface
    const { error } = await supabase
      .from("tenants")
      .update({ api_token: newToken })
      .eq("id", tenant.id);
    setSaving(false);

    if (error) {
      toast.error("حدث خطأ أثناء إنشاء التوكن");
    } else {
      setWebhook({ ...webhook, api_token: newToken });
      toast.success("تم إنشاء توكن جديد");
    }
  };

  if (tenantLoading) {
    return (
      <DashboardLayout title="الإعدادات" subtitle="جاري التحميل...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="الإعدادات" subtitle="إعدادات النظام والبوت">
      <Tabs defaultValue="tenant" className="space-y-6">
        <TabsList className="grid w-full max-w-3xl grid-cols-5">
          <TabsTrigger value="tenant">المستأجر</TabsTrigger>
          <TabsTrigger value="bot">البوت</TabsTrigger>
          <TabsTrigger value="types">أنواع الأسئلة</TabsTrigger>
          <TabsTrigger value="integration">الربط</TabsTrigger>
          <TabsTrigger value="api">API</TabsTrigger>
        </TabsList>

        {/* Tenant Settings */}
        <TabsContent value="tenant">
          <Card className="border-border">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Building className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">معلومات المستأجر</CardTitle>
                  <CardDescription>بيانات شركتك أو متجرك</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* معلومات أساسية */}
              <div>
                <h4 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  المعلومات الأساسية
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="tenantName">اسم الشركة / المتجر</Label>
                    <Input
                      id="tenantName"
                      value={tenantInfo.name}
                      onChange={(e) =>
                        setTenantInfo({ ...tenantInfo, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tenantEmail">البريد الإلكتروني</Label>
                    <Input
                      id="tenantEmail"
                      type="email"
                      dir="ltr"
                      value={tenantInfo.email}
                      onChange={(e) =>
                        setTenantInfo({ ...tenantInfo, email: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tenantPhone">رقم الهاتف</Label>
                    <Input
                      id="tenantPhone"
                      dir="ltr"
                      value={tenantInfo.phone}
                      onChange={(e) =>
                        setTenantInfo({ ...tenantInfo, phone: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerServicePhone">رقم خدمة العملاء</Label>
                    <Input
                      id="customerServicePhone"
                      dir="ltr"
                      placeholder="مثال: +966 12 345 6789"
                      value={tenantInfo.customer_service_phone}
                      onChange={(e) =>
                        setTenantInfo({ ...tenantInfo, customer_service_phone: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* الموقع والعنوان */}
              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  الموقع والعنوان
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="address">العنوان</Label>
                    <Input
                      id="address"
                      placeholder="مثال: شارع الملك فهد، حي العليا"
                      value={tenantInfo.address}
                      onChange={(e) =>
                        setTenantInfo({ ...tenantInfo, address: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">المدينة</Label>
                    <Input
                      id="city"
                      placeholder="مثال: الرياض"
                      value={tenantInfo.city}
                      onChange={(e) =>
                        setTenantInfo({ ...tenantInfo, city: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="country">الدولة</Label>
                    <Input
                      id="country"
                      placeholder="مثال: السعودية"
                      value={tenantInfo.country}
                      onChange={(e) =>
                        setTenantInfo({ ...tenantInfo, country: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* أوقات العمل */}
              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  أوقات العمل
                </h4>
                <div className="space-y-2">
                  <Label htmlFor="workingHours">أوقات العمل</Label>
                  <Input
                    id="workingHours"
                    placeholder="مثال: 9:00 ص - 5:00 م، الأحد - الخميس"
                    value={tenantInfo.working_hours}
                    onChange={(e) =>
                      setTenantInfo({ ...tenantInfo, working_hours: e.target.value })
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    يمكنك كتابة أوقات العمل بالطريقة التي تناسبك
                  </p>
                </div>
              </div>

              <Button onClick={handleSaveTenant} disabled={saving} className="mt-4">
                <Save className="w-4 h-4 ml-2" />
                {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bot Settings */}
        <TabsContent value="bot">
          <Card className="border-border">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center">
                  <Bot className="w-5 h-5 text-accent-foreground" />
                </div>
                <div>
                  <CardTitle className="text-lg">إعدادات البوت</CardTitle>
                  <CardDescription>خصص شخصية ورسائل البوت</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="botName">اسم البوت</Label>
                <Input
                  id="botName"
                  value={botSettings.bot_name}
                  onChange={(e) =>
                    setBotSettings({ ...botSettings, bot_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="welcomeMessage">رسالة بداية المحادثة</Label>
                <Textarea
                  id="welcomeMessage"
                  rows={4}
                  value={botSettings.welcome_message}
                  onChange={(e) =>
                    setBotSettings({ ...botSettings, welcome_message: e.target.value })
                  }
                />
              </div>

              {/* Preview */}
              <div className="p-4 rounded-xl bg-muted/50 border border-border">
                <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  معاينة
                </h4>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full gradient-accent flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-accent-foreground" />
                  </div>
                  <div className="bg-card rounded-xl rounded-tr-none p-3 shadow-sm">
                    <p className="text-sm font-medium text-foreground mb-1">
                      {botSettings.bot_name || "مساعد ذكي"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {botSettings.welcome_message || "مرحباً! كيف يمكنني مساعدتك؟"}
                    </p>
                  </div>
                </div>
              </div>

              <Button onClick={handleSaveBot} disabled={saving}>
                <Save className="w-4 h-4 ml-2" />
                {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Question Types */}
        <TabsContent value="types">
          <QuestionTypesManager />
        </TabsContent>

        {/* Integration Settings */}
        <TabsContent value="integration">
          <div className="space-y-6">
            {/* Webhook */}
            <Card className="border-border">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                    <Webhook className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">الويب هوك</CardTitle>
                    <CardDescription>رابط الاتصال مع n8n أو أي خدمة أخرى</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>رابط الويب هوك</Label>
                  <div className="flex gap-2">
                    <Input
                      value={webhook.webhook_url}
                      readOnly
                      dir="ltr"
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleCopy(webhook.webhook_url, "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Token */}
            <Card className="border-border">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                    <Key className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">التوكن الخاص</CardTitle>
                    <CardDescription>مفتاح المصادقة للوصول إلى API</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>التوكن</Label>
                  <div className="flex gap-2">
                    <Input
                      value={webhook.api_token}
                      readOnly
                      dir="ltr"
                      type="password"
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleCopy(webhook.api_token, "التوكن")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleGenerateToken}
                      disabled={saving}
                    >
                      <RefreshCw className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    ⚠️ إنشاء توكن جديد سيبطل التوكن السابق
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Coming Soon */}
            <Card className="border-border border-dashed opacity-60">
              <CardContent className="p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-4">
                  <Bot className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="font-medium text-foreground mb-2">التحليلات</h3>
                <p className="text-sm text-muted-foreground">
                  سيتم إضافة لوحة تحليلات شاملة قريباً
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* API List */}
        <TabsContent value="api">
          <div className="space-y-6">
            {/* Base URL */}
            <Card className="border-border">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Code className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">API للمطورين</CardTitle>
                    <CardDescription>جميع الروابط المتاحة للتكامل مع وكلاء الذكاء الاصطناعي</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <h4 className="text-sm font-medium text-foreground mb-2">الرابط الرئيسي (Base URL)</h4>
                  <div className="flex gap-2">
                    <Input
                      value="https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1"
                      readOnly
                      dir="ltr"
                      className="font-mono text-sm bg-background"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1", "الرابط الرئيسي")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-accent/5 border border-accent/20">
                  <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                    <Key className="w-4 h-4" />
                    المصادقة (Authentication)
                  </h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    جميع الطلبات تتطلب إرسال التوكن في الـ Header:
                  </p>
                  <code className="block p-3 rounded-lg bg-background border text-sm font-mono" dir="ltr">
                    x-api-token: {webhook.api_token || "YOUR_API_TOKEN"}
                  </code>
                </div>
              </CardContent>
            </Card>

            {/* API Endpoints */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-lg">قائمة الـ Endpoints</CardTitle>
                <CardDescription>جميع النقاط المتاحة للاستخدام</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Get Tenant Info */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-emerald-500/10 text-emerald-600 rounded">GET</span>
                      <h4 className="font-medium text-foreground">معلومات المستأجر والبوت</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/get-tenant-info", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /get-tenant-info
                  </code>
                  <p className="text-sm text-muted-foreground">
                    يُرجع اسم البوت، رسالة الترحيب، معلومات الشركة، أوقات العمل، ورقم خدمة العملاء
                  </p>
                </div>

                {/* Get QA */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-emerald-500/10 text-emerald-600 rounded">GET</span>
                      <h4 className="font-medium text-foreground">قاعدة المعرفة (الأسئلة والأجوبة)</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/get-qa", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /get-qa
                  </code>
                  <p className="text-sm text-muted-foreground">
                    يُرجع جميع الأسئلة والأجوبة المحفوظة بتنسيق مبسط للذكاء الاصطناعي
                  </p>
                </div>

                {/* Get Products/Services */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-emerald-500/10 text-emerald-600 rounded">GET</span>
                      <h4 className="font-medium text-foreground">المنتجات والخدمات</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/get-products-services", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /get-products-services
                  </code>
                  <p className="text-sm text-muted-foreground">
                    يُرجع قائمة المنتجات والخدمات مع الأسعار والتفاصيل
                  </p>
                </div>

                {/* Get Offers */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-emerald-500/10 text-emerald-600 rounded">GET</span>
                      <h4 className="font-medium text-foreground">العروض</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/get-offers", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /get-offers?active=true
                  </code>
                  <p className="text-sm text-muted-foreground">
                    يُرجع قائمة العروض مع الصور والأسعار وتواريخ الانتهاء. أضف <code className="text-primary">?active=true</code> لإرجاع العروض الفعالة فقط
                  </p>
                </div>

                {/* Get Customers */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-emerald-500/10 text-emerald-600 rounded">GET</span>
                      <h4 className="font-medium text-foreground">البحث عن عميل</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/get-customers?phone=+966...", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /get-customers?phone=+966...
                  </code>
                  <p className="text-sm text-muted-foreground">
                    البحث عن عميل برقم الهاتف، يُرجع بياناته إن وُجد
                  </p>
                </div>

                {/* Create Customer */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-500/10 text-blue-600 rounded">POST</span>
                      <h4 className="font-medium text-foreground">إضافة عميل جديد</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/create-customer", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /create-customer
                  </code>
                  <p className="text-sm text-muted-foreground mb-2">
                    إنشاء عميل جديد (مع التحقق من التكرار)
                  </p>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-primary hover:underline">عرض Body المطلوب</summary>
                    <pre className="mt-2 p-3 rounded bg-muted font-mono text-xs overflow-x-auto" dir="ltr">{`{
  "name": "اسم العميل",
  "phone": "+966...",
  "email": "email@example.com",
  "notes": "ملاحظات اختيارية"
}`}</pre>
                  </details>
                </div>

                {/* Create New Question */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-500/10 text-blue-600 rounded">POST</span>
                      <h4 className="font-medium text-foreground">تسجيل سؤال جديد</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/create-new-question", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /create-new-question
                  </code>
                  <p className="text-sm text-muted-foreground mb-2">
                    تسجيل سؤال لم يجد البوت إجابة له
                  </p>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-primary hover:underline">عرض Body المطلوب</summary>
                    <pre className="mt-2 p-3 rounded bg-muted font-mono text-xs overflow-x-auto" dir="ltr">{`{
  "question": "نص السؤال",
  "asked_by": "رقم هاتف العميل (اختياري)"
}`}</pre>
                  </details>
                </div>

                {/* Log Conversation */}
                <div className="p-4 rounded-xl border border-border hover:border-primary/50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-500/10 text-blue-600 rounded">POST</span>
                      <h4 className="font-medium text-foreground">تسجيل محادثة كاملة</h4>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy("https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/log-conversation", "الرابط")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <code className="block p-2 rounded bg-muted text-sm font-mono mb-2" dir="ltr">
                    /log-conversation
                  </code>
                  <p className="text-sm text-muted-foreground mb-2">
                    حفظ المحادثة كاملة مع جميع الرسائل
                  </p>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-primary hover:underline">عرض Body المطلوب</summary>
                    <pre className="mt-2 p-3 rounded bg-muted font-mono text-xs overflow-x-auto" dir="ltr">{`{
  "customer_phone": "+966...",
  "customer_name": "اسم العميل (اختياري)",
  "channel": "telegram | whatsapp",
  "messages": [
    { "content": "مرحبا", "sender": "customer" },
    { "content": "أهلا بك!", "sender": "bot" }
  ]
}`}</pre>
                  </details>
                </div>
              </CardContent>
            </Card>

            {/* Usage Example */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  مثال على الاستخدام
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="p-4 rounded-xl bg-muted font-mono text-sm overflow-x-auto" dir="ltr">{`// مثال باستخدام JavaScript/Node.js
const response = await fetch(
  "https://fldxnjonxlgadiqpfaqn.supabase.co/functions/v1/get-qa",
  {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "x-api-token": "${webhook.api_token || "YOUR_API_TOKEN"}"
    }
  }
);
const data = await response.json();
console.log(data);`}</pre>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default Settings;
