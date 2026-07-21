import { Button } from "@/components/ui/button";
import { MessageSquare, Bot, ArrowLeft, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen gradient-hero overflow-hidden">
      {/* Tech Grid Background */}
      <div className="absolute inset-0 tech-grid opacity-20" />
      
      {/* Floating Elements - تحسين المواقع والألوان */}
      <div className="absolute top-32 right-10 md:right-32 w-48 md:w-72 h-48 md:h-72 bg-accent/15 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-32 left-10 md:left-32 w-64 md:w-96 h-64 md:h-96 bg-primary/15 rounded-full blur-3xl animate-pulse-slow" />
      
      <div className="container relative z-10 flex flex-col items-center justify-center min-h-screen py-16 md:py-20 text-center px-4">
        {/* Badge - تحسين التباعد */}
        <div className="inline-flex items-center gap-2 px-5 py-2.5 mb-6 md:mb-8 rounded-full glass-effect border border-white/10 animate-fade-in">
          <Zap className="w-4 h-4 text-accent" />
          <span className="text-sm text-white/90 font-medium">منصة ذكية لإدارة المحادثات</span>
        </div>

        {/* Main Title - تحسين الحجم والتباعد */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-white mb-4 md:mb-6 animate-fade-in-up leading-tight">
          وكيل الذكاء الاصطناعي
          <br />
          <span className="gradient-text">لخدمة عملائك</span>
        </h1>

        {/* Description - تحسين التباعد والحجم */}
        <p className="text-base sm:text-lg md:text-xl text-white/70 max-w-2xl mb-8 md:mb-10 animate-fade-in-up leading-relaxed px-2" style={{ animationDelay: "0.1s" }}>
          اربط متجرك أو عملك مع تيليجرام وواتساب، ودع الذكاء الاصطناعي يجيب على استفسارات عملائك بشكل تلقائي ومخصص
        </p>

        {/* CTA Buttons - تحسين الترتيب للعربية */}
        <div className="flex flex-col sm:flex-row-reverse gap-3 sm:gap-4 animate-fade-in-up w-full sm:w-auto" style={{ animationDelay: "0.2s" }}>
          <Button variant="hero" size="xl" onClick={() => navigate("/register")} className="w-full sm:w-auto">
            ابدأ مجاناً
            <ArrowLeft className="w-5 h-5 mr-2" />
          </Button>
          <Button variant="glass" size="xl" onClick={() => navigate("/login")} className="w-full sm:w-auto">
            تسجيل الدخول
          </Button>
        </div>

        {/* Integration Visual - تحسين الألوان والخلفيات */}
        <div className="relative mt-12 md:mt-16 lg:mt-20 w-full max-w-4xl animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
          <div className="relative flex items-center justify-center gap-4 sm:gap-6 md:gap-8">
            {/* Telegram Card */}
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 sm:p-5 md:p-6 animate-float border border-white/20 hover:bg-white transition-all duration-300 shadow-xl" style={{ animationDelay: "0s" }}>
              <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl bg-gradient-to-br from-[#0088cc] to-[#0077b5] flex items-center justify-center mb-2 sm:mb-3 shadow-lg shadow-[#0088cc]/30">
                <svg className="w-7 h-7 sm:w-8 sm:h-8 md:w-10 md:h-10 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                </svg>
              </div>
              <span className="text-slate-800 font-semibold text-sm sm:text-base">تيليجرام</span>
            </div>

            {/* Center Bot - تحسين الحجم والتأثيرات */}
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 rounded-2xl md:rounded-3xl gradient-accent flex items-center justify-center shadow-glow">
                <Bot className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 text-white" />
              </div>
              {/* Connection Lines */}
              <div className="hidden sm:block absolute top-1/2 -right-4 md:-right-8 w-4 md:w-8 h-0.5 bg-gradient-to-r from-accent to-transparent" />
              <div className="hidden sm:block absolute top-1/2 -left-4 md:-left-8 w-4 md:w-8 h-0.5 bg-gradient-to-l from-accent to-transparent" />
            </div>

            {/* WhatsApp Card */}
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 sm:p-5 md:p-6 animate-float border border-white/20 hover:bg-white transition-all duration-300 shadow-xl" style={{ animationDelay: "0.5s" }}>
              <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl bg-gradient-to-br from-[#25D366] to-[#128C7E] flex items-center justify-center mb-2 sm:mb-3 shadow-lg shadow-[#25D366]/30">
                <svg className="w-7 h-7 sm:w-8 sm:h-8 md:w-10 md:h-10 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </div>
              <span className="text-slate-800 font-semibold text-sm sm:text-base">واتساب</span>
            </div>
          </div>

          {/* Chat Bubble - تحسين الموقع والتصميم */}
          <div className="absolute -bottom-6 sm:-bottom-8 md:-bottom-10 left-1/2 transform -translate-x-1/2 sm:translate-x-0 sm:left-auto sm:right-4 md:right-10 bg-white/95 backdrop-blur-sm rounded-xl p-3 sm:p-4 max-w-[200px] sm:max-w-xs animate-fade-in border border-white/20 shadow-xl" style={{ animationDelay: "0.6s" }}>
            <div className="flex items-start gap-2 sm:gap-3">
              <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-accent mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs sm:text-sm text-slate-700">مرحباً! كيف يمكنني مساعدتك؟</p>
                <span className="text-[10px] sm:text-xs text-slate-400">الآن</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
