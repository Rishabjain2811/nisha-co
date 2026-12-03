import { MessageCircle } from "lucide-react";
import { generalWaMessage, waLink } from "@/lib/whatsapp";

export function WhatsAppFloat() {
  return (
    <a
      href={waLink(generalWaMessage())}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Nisha on WhatsApp"
      className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-lg shadow-black/20 hover:scale-105 transition-transform"
    >
      <MessageCircle size={26} />
    </a>
  );
}
