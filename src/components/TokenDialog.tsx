import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trackEvent } from "../lib/gtag";

interface TokenDialogProps {
  isOpen: boolean;
  currentToken: string;
  onClose: () => void;
  onSave: (token: string) => void;
  onReset: () => void;
}

function TokenDialog({
  isOpen,
  currentToken,
  onClose,
  onSave,
  onReset,
}: TokenDialogProps) {
  const [tempToken, setTempToken] = useState(currentToken);

  useEffect(() => {
    if (isOpen) {
      setTempToken(currentToken);
    }
  }, [isOpen, currentToken]);

  const handleSave = () => {
    const trimmed = tempToken.trim();
    if (!trimmed) {
      trackEvent("reset_access_token");
      onReset();
      onClose();
      return;
    }
    trackEvent("save_access_token");
    onSave(trimmed);
    onClose();
  };

  const handleReset = () => {
    trackEvent("reset_access_token");
    onReset();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>Set Mapbox Access Token</DialogTitle>
          <DialogDescription>
            Enter your Mapbox access token. This will be saved locally and will
            not be shared with us. Leave blank or reset to use the built-in
            default token. You can get a free token from{" "}
            <a
              className="text-red-600 underline"
              href="https://www.mapbox.com/signup/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Mapbox
            </a>
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Input
            type="text"
            aria-label="Mapbox access token"
            value={tempToken}
            onChange={(e) => setTempToken(e.target.value)}
            placeholder="pk.your_token_here"
          />
        </div>
        <DialogFooter className="flex sm:justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            className="text-red-600 hover:text-red-700 hover:bg-red-50 hover:cursor-pointer"
            onClick={handleReset}
          >
            Reset to default
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="hover:cursor-pointer"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="hover:cursor-pointer"
              onClick={handleSave}
            >
              Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default TokenDialog;
