-- Allow users to delete their tenant's conversations
CREATE POLICY "Users can delete their tenant's conversations" 
ON public.conversations 
FOR DELETE 
USING (tenant_id = get_user_tenant_id());

-- Allow users to delete messages from their tenant's conversations
CREATE POLICY "Users can delete messages from their tenant's conversations" 
ON public.messages 
FOR DELETE 
USING (conversation_id IN (
  SELECT id FROM conversations WHERE tenant_id = get_user_tenant_id()
));