import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  MessageSquare, 
  Search, 
  User, 
  Clock,
  ChevronLeft,
  Bot,
  Trash2,
  CalendarIcon,
  X
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/useTenant";
import { format, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { ar } from "date-fns/locale";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  content: string;
  sender: string;
  created_at: string;
}

interface Conversation {
  id: string;
  created_at: string;
  channel: string | null;
  status: string | null;
  customer_id: string;
  customers: {
    name: string;
    phone: string;
  } | null;
}

const Conversations = () => {
  const { conversationId } = useParams();
  const [searchParams] = useSearchParams();
  const phoneFilter = searchParams.get("phone");
  const navigate = useNavigate();
  const { tenant, loading: tenantLoading } = useTenant();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(phoneFilter || "");
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  
  // Selection & Delete state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingIds, setDeletingIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Date filter state
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  useEffect(() => {
    const fetchConversations = async () => {
      if (!tenant) return;

      try {
        const { data, error } = await supabase
          .from("conversations")
          .select(`
            id,
            created_at,
            channel,
            status,
            customer_id,
            customers (name, phone)
          `)
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setConversations(data || []);
        setInitialLoadDone(true);
      } catch (error) {
        console.error("Error fetching conversations:", error);
      } finally {
        setLoading(false);
      }
    };

    if (tenant) {
      fetchConversations();
    } else if (!tenantLoading) {
      setLoading(false);
    }
  }, [tenant, tenantLoading]);

  // Auto-select conversation from URL param
  useEffect(() => {
    if (conversationId && initialLoadDone && conversations.length > 0 && !selectedConversation) {
      const conv = conversations.find((c) => c.id === conversationId);
      if (conv) {
        setSelectedConversation(conv);
        fetchMessages(conv.id);
      }
    }
  }, [conversationId, initialLoadDone, conversations, selectedConversation]);

  const fetchMessages = async (convId: string) => {
    setMessagesLoading(true);
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", convId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setMessagesLoading(false);
    }
  };

  const handleSelectConversation = (conversation: Conversation) => {
    if (isSelectionMode) {
      toggleSelection(conversation.id);
    } else {
      setSelectedConversation(conversation);
      fetchMessages(conversation.id);
      // Update URL without full navigation
      navigate(`/dashboard/conversations/${conversation.id}`, { replace: true });
    }
  };

  const handleBackToList = () => {
    setSelectedConversation(null);
    setMessages([]);
    navigate("/dashboard/conversations", { replace: true });
  };

  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredConversations.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredConversations.map((c) => c.id)));
    }
  };

  const cancelSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    setDeletingIds(Array.from(selectedIds));
    setDeleteDialogOpen(true);
  };

  const handleDeleteSingle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingIds([id]);
    setDeleteDialogOpen(true);
  };

  const handleDeleteFromDetail = () => {
    if (!selectedConversation) return;
    setDeletingIds([selectedConversation.id]);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    try {
      // First delete all messages for these conversations
      const { error: messagesError } = await supabase
        .from("messages")
        .delete()
        .in("conversation_id", deletingIds);

      if (messagesError) throw messagesError;

      // Then delete the conversations
      const { error: conversationsError } = await supabase
        .from("conversations")
        .delete()
        .in("id", deletingIds);

      if (conversationsError) throw conversationsError;

      // Update local state
      setConversations((prev) => prev.filter((c) => !deletingIds.includes(c.id)));
      setSelectedIds(new Set());
      
      // If we deleted from detail view, go back to list
      if (selectedConversation && deletingIds.includes(selectedConversation.id)) {
        setSelectedConversation(null);
        setMessages([]);
      }

      toast.success(`تم حذف ${deletingIds.length} محادثة بنجاح`);
    } catch (error) {
      console.error("Error deleting conversations:", error);
      toast.error("حدث خطأ أثناء حذف المحادثات");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setDeletingIds([]);
    }
  };

  const filteredConversations = conversations.filter((conv) => {
    const customerName = conv.customers?.name?.toLowerCase() || "";
    const customerPhone = conv.customers?.phone || "";
    const query = searchQuery.toLowerCase();
    const matchesSearch = customerName.includes(query) || customerPhone.includes(query);
    
    // Date filter
    const convDate = new Date(conv.created_at);
    let matchesDate = true;
    
    if (dateFrom && dateTo) {
      matchesDate = isWithinInterval(convDate, {
        start: startOfDay(dateFrom),
        end: endOfDay(dateTo),
      });
    } else if (dateFrom) {
      matchesDate = convDate >= startOfDay(dateFrom);
    } else if (dateTo) {
      matchesDate = convDate <= endOfDay(dateTo);
    }
    
    return matchesSearch && matchesDate;
  });

  const clearDateFilter = () => {
    setDateFrom(undefined);
    setDateTo(undefined);
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "d MMM yyyy - h:mm a", { locale: ar });
  };

  const getChannelLabel = (channel: string | null) => {
    switch (channel) {
      case "telegram":
        return "تيليجرام";
      case "whatsapp":
        return "واتساب";
      case "web":
        return "الموقع";
      default:
        return channel || "غير محدد";
    }
  };

  if (loading || tenantLoading) {
    return (
      <DashboardLayout title="المحادثات" subtitle="جاري التحميل...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  // عرض تفاصيل المحادثة
  if (selectedConversation) {
    return (
      <DashboardLayout 
        title="تفاصيل المحادثة" 
        subtitle={`محادثة مع ${selectedConversation.customers?.name || "عميل غير معروف"}`}
      >
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost" 
              onClick={handleBackToList}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              العودة للقائمة
            </Button>
            <div className="flex items-center gap-2">
              <Button 
                variant="destructive" 
                size="sm"
                onClick={handleDeleteFromDetail}
                className="gap-2"
              >
                <Trash2 className="w-4 h-4" />
                حذف المحادثة
              </Button>
              <Badge variant="secondary">
                {getChannelLabel(selectedConversation.channel)}
              </Badge>
              <Badge variant="outline">
                {formatDate(selectedConversation.created_at)}
              </Badge>
            </div>
          </div>

          {/* Customer Info */}
          <Card className="border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">
                    {selectedConversation.customers?.name || "عميل غير معروف"}
                  </h3>
                  <p className="text-sm text-muted-foreground" dir="ltr">
                    {selectedConversation.customers?.phone || "لا يوجد رقم"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Messages */}
          <Card className="border-border">
            <CardContent className="p-0">
              {messagesLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : messages.length > 0 ? (
                <ScrollArea className="h-[500px] p-4">
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${
                          message.sender === "bot" ? "justify-start" : "justify-end"
                        }`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                            message.sender === "bot"
                              ? "bg-muted text-foreground rounded-tl-none"
                              : "bg-primary text-primary-foreground rounded-tr-none"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {message.sender === "bot" ? (
                              <Bot className="w-4 h-4" />
                            ) : (
                              <User className="w-4 h-4" />
                            )}
                            <span className="text-xs opacity-70">
                              {message.sender === "bot" ? "البوت" : "العميل"}
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          <p className="text-xs opacity-50 mt-2">
                            {format(new Date(message.created_at), "h:mm a", { locale: ar })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                  <MessageSquare className="w-12 h-12 mb-4 opacity-50" />
                  <p>لا توجد رسائل في هذه المحادثة</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Delete Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
              <AlertDialogDescription>
                هل أنت متأكد من حذف هذه المحادثة؟ سيتم حذف جميع الرسائل المرتبطة بها. هذا الإجراء لا يمكن التراجع عنه.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                disabled={isDeleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isDeleting ? "جاري الحذف..." : "حذف"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DashboardLayout>
    );
  }

  // عرض قائمة المحادثات
  return (
    <DashboardLayout 
      title="المحادثات" 
      subtitle={`${conversations.length} محادثة مؤرشفة`}
    >
      <div className="space-y-6">
        {/* Search & Date Filter */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input
                placeholder="ابحث باسم العميل أو رقم الهاتف..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>
            
            {/* Date Filter */}
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-right font-normal",
                      !dateFrom && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="ml-2 h-4 w-4" />
                    {dateFrom ? format(dateFrom, "d MMM yyyy", { locale: ar }) : "من تاريخ"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={setDateFrom}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
              
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-right font-normal",
                      !dateTo && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="ml-2 h-4 w-4" />
                    {dateTo ? format(dateTo, "d MMM yyyy", { locale: ar }) : "إلى تاريخ"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={setDateTo}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
              
              {(dateFrom || dateTo) && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearDateFilter}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
          
          {/* Selection Actions */}
          {conversations.length > 0 && (
            <div className="flex gap-2">
              {isSelectionMode ? (
                <>
                  <Button 
                    variant="outline" 
                    onClick={cancelSelectionMode}
                  >
                    إلغاء
                  </Button>
                  <Button 
                    variant="destructive" 
                    onClick={handleDeleteSelected}
                    disabled={selectedIds.size === 0}
                    className="gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    حذف ({selectedIds.size})
                  </Button>
                </>
              ) : (
                <Button 
                  variant="outline" 
                  onClick={() => setIsSelectionMode(true)}
                  className="gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  تحديد للحذف
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Select All (when in selection mode) */}
        {isSelectionMode && filteredConversations.length > 0 && (
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Checkbox 
              checked={selectedIds.size === filteredConversations.length}
              onCheckedChange={toggleSelectAll}
              id="select-all"
            />
            <label htmlFor="select-all" className="text-sm cursor-pointer">
              تحديد الكل ({filteredConversations.length})
            </label>
          </div>
        )}

        {/* Conversations List */}
        {filteredConversations.length > 0 ? (
          <div className="grid gap-4">
            {filteredConversations.map((conv) => (
              <Card 
                key={conv.id} 
                className={`border-border hover:shadow-md transition-shadow cursor-pointer ${
                  selectedIds.has(conv.id) ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => handleSelectConversation(conv)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {isSelectionMode && (
                        <Checkbox 
                          checked={selectedIds.has(conv.id)}
                          onCheckedChange={() => toggleSelection(conv.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      )}
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-lg font-semibold text-primary">
                          {conv.customers?.name?.charAt(0) || "؟"}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {conv.customers?.name || "عميل غير معروف"}
                        </h3>
                        <p className="text-sm text-muted-foreground" dir="ltr">
                          {conv.customers?.phone || "لا يوجد رقم"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {!isSelectionMode && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={(e) => handleDeleteSingle(conv.id, e)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                      <div className="flex flex-col items-end gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {getChannelLabel(conv.channel)}
                        </Badge>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {formatDate(conv.created_at)}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-border">
            <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <MessageSquare className="w-16 h-16 mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">لا توجد محادثات</h3>
              <p className="text-sm text-center">
                {searchQuery 
                  ? "لا توجد نتائج تطابق بحثك" 
                  : "ستظهر المحادثات هنا عندما يتواصل العملاء مع البوت"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف {deletingIds.length === 1 ? "هذه المحادثة" : `${deletingIds.length} محادثات`}؟ 
              سيتم حذف جميع الرسائل المرتبطة بها. هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "جاري الحذف..." : "حذف"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default Conversations;
