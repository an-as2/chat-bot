import { 
  MessageSquare, 
  Users, 
  HelpCircle, 
  Settings, 
  BarChart3, 
  Shield,
  Zap,
  Globe
} from "lucide-react";

const features = [
  {
    icon: MessageSquare,
    title: "إدارة المحادثات",
    description: "تتبع جميع المحادثات مع العملاء وأرشفتها للرجوع إليها لاحقاً",
  },
  {
    icon: Users,
    title: "إدارة العملاء",
    description: "قاعدة بيانات شاملة لمعلومات العملاء مع سجل المحادثات",
  },
  {
    icon: HelpCircle,
    title: "قاعدة المعرفة",
    description: "أنشئ مكتبة من الأسئلة والأجوبة لتدريب الوكيل الذكي",
  },
  {
    icon: Zap,
    title: "ردود فورية",
    description: "إجابات تلقائية وذكية على استفسارات العملاء على مدار الساعة",
  },
  {
    icon: Globe,
    title: "تعدد القنوات",
    description: "تكامل سلس مع تيليجرام وواتساب ومنصات المراسلة الأخرى",
  },
  {
    icon: BarChart3,
    title: "تحليلات متقدمة",
    description: "رؤى وإحصائيات تفصيلية عن أداء خدمة العملاء",
  },
  {
    icon: Settings,
    title: "تخصيص كامل",
    description: "خصص ردود البوت وشخصيته ليتناسب مع هوية عملك",
  },
  {
    icon: Shield,
    title: "أمان عالي",
    description: "بيانات مشفرة وحماية متقدمة لخصوصية عملائك",
  },
];

export const FeaturesSection = () => {
  return (
    <section className="py-24 bg-background relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 tech-grid opacity-50" />
      
      <div className="container relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4">
            المميزات
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            كل ما تحتاجه لخدمة عملاء استثنائية
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            منصة متكاملة تجمع بين الذكاء الاصطناعي وسهولة الاستخدام
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group p-6 rounded-2xl bg-card border border-border hover:border-accent/50 transition-all duration-300 hover:shadow-lg animate-fade-in-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="w-12 h-12 rounded-xl gradient-accent flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <feature.icon className="w-6 h-6 text-accent-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
