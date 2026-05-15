import { useState, useRef, useEffect } from "react";
import { ModeToggle } from "@/components/mode-toggle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, UploadCloud, MoreVertical, Copy, Download, Loader2, Music, Video, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { api } from "@/api";
import type { SearchResultItem, FormatItem, IdentifyResponse } from "@/api";
import { Skeleton } from "@/components/ui/skeleton";

export default function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [identifiedSong, setIdentifiedSong] = useState<IdentifyResponse | null>(null);
  
  // File Upload State
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dialog State
  const [selectedResult, setSelectedResult] = useState<SearchResultItem | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoadingFormats, setIsLoadingFormats] = useState(false);
  const [formats, setFormats] = useState<FormatItem[]>([]);
  const [formatFilter, setFormatFilter] = useState<"audio" | "video" | "both">("video");  // video by default 
  const [selectedFormatId, setSelectedFormatId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Perform search logic isolated
  const performSearch = async (query: string) => {
    setIsSearching(true);
    setResults([]);
    try {
      const data = await api.search(query);
      setResults(data.results);
      if (data.results.length === 0) {
        toast("Aucun résultat trouvé.");
      }
    } catch (error) {
      toast.error("Erreur lors de la recherche.");
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("q");
      if (q) {
        setSearchQuery(q);
        performSearch(q);
      } else {
        setSearchQuery("");
        setResults([]);
      }
    };

    window.addEventListener("popstate", handlePopState);
    handlePopState(); // Trigger on initial load

    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;

    setIdentifiedSong(null);
    const url = new URL(window.location.href);
    url.searchParams.set("q", searchQuery);
    window.history.pushState({}, "", url);

    performSearch(searchQuery);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setResults([]);
    setIdentifiedSong(null);
    try {
      const data = await api.identify(file);
      setIdentifiedSong(data);
      toast.success(`Identifié : ${data.title} - ${data.artist}`);
      // Launch search automatically with Title + Artist
      const query = `${data.title} ${data.artist}`;
      setSearchQuery(query);
      
      const url = new URL(window.location.href);
      url.searchParams.set("q", query);
      window.history.pushState({}, "", url);
      
      performSearch(query);
    } catch (error) {
      toast.error("Impossible d'identifier ce fichier.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success("Lien copié dans le presse-papiers !");
  };

  const openDownloadDialog = async (item: SearchResultItem) => {
    setSelectedResult(item);
    setFormats([]);
    setSelectedFormatId(null);
    setIsDialogOpen(true);
    setIsLoadingFormats(true);

    try {
      const data = await api.getFormats(item.url);
      setFormats(data.formats);
    } catch (error) {
      toast.error("Erreur lors de la récupération des formats.");
      setIsDialogOpen(false);
    } finally {
      setIsLoadingFormats(false);
    }
  };

  const handleDownload = async () => {
    if (!selectedResult || !selectedFormatId) return;

    setIsDownloading(true);
    toast("Le téléchargement commence...");
    try {
      await api.downloadFile(selectedResult.url, selectedFormatId);
      toast.success("Téléchargement en cours ...");
      setIsDialogOpen(false);
    } catch (error) {
      toast.error("Erreur lors du téléchargement.");
    } finally {
      setIsDownloading(false);
    }
  };

  const filteredFormats = formats
    .filter(f => {
      const isAudio = f.type === 'Audio seul' || f.resolution === 'audio only';
      const isVideo = !isAudio;
      if (formatFilter === "audio") return isAudio;
      if (formatFilter === "video") return isVideo;
      return true;
    })
    .sort((a, b) => {
      // Priorité aux formats natifs (pas de fusion bv+ba)
      const isAFusion = a.format_id.includes('+') || a.format_id.includes('best');
      const isBFusion = b.format_id.includes('+') || b.format_id.includes('best');
      
      if (!isAFusion && isBFusion) return -1;
      if (isAFusion && !isBFusion) return 1;
      return 0;
    });

  return (
    <div className="min-h-screen bg-background text-foreground bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-background to-background flex flex-col items-center p-4 sm:p-8 font-sans">
      
      {/* Header */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-purple-500">
          MuseDrop
        </h1>
        <ModeToggle />
      </div>

      {/* Main Container - Glassmorphism */}
      <Card className="w-full max-w-4xl bg-card/40 backdrop-blur-xl border-white/10 shadow-2xl overflow-hidden">
        
        {/* Top Section: Search/Upload */}
        <div className="p-6 border-b border-white/5 bg-black/10 dark:bg-black/20">
          <Tabs defaultValue="text" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="text">Recherche Texte</TabsTrigger>
              <TabsTrigger value="file">Identifier un fichier</TabsTrigger>
            </TabsList>
            
            <TabsContent value="text" className="mt-0">
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input 
                  placeholder="Rechercher une musique, un artiste ou coller un lien..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-background/60 border-white/10 text-lg py-6"
                />
                <Button type="submit" size="lg" disabled={isSearching} className="py-6 px-8 bg-indigo-600 hover:bg-indigo-700 text-white">
                  {isSearching ? <Loader2 className="animate-spin" /> : <Search className="w-5 h-5" />}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="file" className="mt-0">
              <div 
                className="border-2 border-dashed border-white/20 rounded-xl p-10 flex flex-col items-center justify-center bg-background/30 hover:bg-background/50 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                  accept="audio/*,video/*"
                />
                {isUploading ? (
                  <div className="flex flex-col items-center text-indigo-400">
                    <Loader2 className="w-12 h-12 animate-spin mb-4" />
                    <p className="text-lg font-medium">Écoute et identification en cours...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-muted-foreground">
                    <UploadCloud className="w-12 h-12 mb-4" />
                    <p className="text-lg font-medium">Cliquez ou glissez un fichier audio/vidéo ici</p>
                    <p className="text-sm mt-2 opacity-70">Formats supportés: MP3, MP4, WAV, etc.</p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Bottom Section: Results */}
        <div className="p-6 min-h-[400px]">
          {identifiedSong && (
            <Card className="mb-8 bg-indigo-500/10 border-indigo-500/30 p-6 flex flex-col sm:flex-row gap-6 items-center animate-in fade-in slide-in-from-top-4 duration-500 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-2 z-10">
                 <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white/10" onClick={() => setIdentifiedSong(null)}>
                   <X className="w-4 h-4" />
                 </Button>
              </div>
              
              {identifiedSong.thumbnail_url && (
                <div className="relative w-full sm:w-48 aspect-square shrink-0">
                  <img 
                    src={identifiedSong.thumbnail_url} 
                    className="w-full h-full rounded-xl object-cover shadow-2xl border border-white/10" 
                    alt="Pochette"
                  />
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                </div>
              )}
              
              <div className="flex-1 min-w-0 text-center sm:text-left flex flex-col justify-center">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-3">
                  <span className="px-2.5 py-1 bg-indigo-500 text-[10px] font-bold text-white uppercase tracking-widest rounded-full shadow-lg shadow-indigo-500/20">
                    Musique identifiée
                  </span>
                  {identifiedSong.confidence && identifiedSong.confidence > 0.8 && (
                    <span className="text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">
                      Identification précise
                    </span>
                  )}
                </div>
                
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight mb-1 truncate">
                  {identifiedSong.title}
                </h3>
                <p className="text-xl text-muted-foreground font-medium truncate">
                  {identifiedSong.artist}
                </p>
                
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-4 text-sm text-muted-foreground/70">
                  {identifiedSong.year && (
                    <div className="flex items-center gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-white/20" />
                      <span>{identifiedSong.year}</span>
                    </div>
                  )}
                  {identifiedSong.youtube_url && (
                    <a 
                      href={identifiedSong.youtube_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1.5"
                    >
                      <Video className="w-4 h-4" />
                      Voir sur YouTube
                    </a>
                  )}
                </div>
              </div>
            </Card>
          )}

          {isSearching ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-16 w-24 rounded-md" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold mb-4 text-muted-foreground text-left">Résultats de recherche</h3>
              {results.map((item) => (
                <Card key={item.id} className="bg-background/40 hover:bg-background/60 transition-colors border-white/5 overflow-hidden flex flex-row items-center p-2 sm:p-3 pr-2 sm:pr-4 gap-3 sm:gap-4">
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="relative w-24 h-16 sm:w-32 sm:h-20 shrink-0 bg-black/20 rounded overflow-hidden block group">
                    {item.thumbnail_url ? (
                      <img src={item.thumbnail_url} alt={item.title} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><Music className="opacity-20 w-6 h-6" /></div>
                    )}
                    {item.duration && (
                      <div className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] sm:text-[10px] px-1 rounded pointer-events-none">
                        {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                      </div>
                    )}
                  </a>
                  
                  <div className="flex-1 min-w-0 text-left">
                    <h4 className="font-medium text-sm sm:text-base truncate">{item.title}</h4>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs sm:text-sm text-muted-foreground mt-1">
                      {item.url.includes('youtube.com') && <Video className="w-3 h-3 sm:w-4 sm:h-4 text-red-500 shrink-0" />}
                      <span className="truncate max-w-[120px] sm:max-w-[200px]">{item.channel}</span>
                      {item.view_count && (
                        <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                          <span className="text-[10px]">•</span>
                          <span>{new Intl.NumberFormat('fr-FR', { notation: "compact" }).format(item.view_count)} vues</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger className="shrink-0 inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-9 w-9 border-0 bg-transparent cursor-pointer">
                      <MoreVertical className="w-5 h-5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 bg-popover/95 backdrop-blur-xl">
                      <DropdownMenuItem onClick={() => handleCopyLink(item.url)} className="cursor-pointer">
                        <Copy className="w-4 h-4 mr-2" /> Copier le lien
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openDownloadDialog(item)} className="cursor-pointer text-indigo-500 focus:text-indigo-400">
                        <Download className="w-4 h-4 mr-2" /> Télécharger
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Card>
              ))}
            </div>
          ) : (
             <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 py-20">
               <Music className="w-16 h-16 mb-4 opacity-20" />
               <p>Aucun résultat. Faites une recherche ou uploadez un fichier pour commencer.</p>
             </div>
          )}
        </div>
      </Card>

      <p className="mt-8 text-[10px] text-muted-foreground/40 max-w-2xl text-center leading-relaxed">
        Note : Pour des raisons de politiques commerciales ou de sécurité de YouTube, certains formats haute résolution peuvent être restreints. 
        Le format 360p est généralement le standard disponible pour garantir une extraction stable et rapide.
        Eviter au maximum le format marqué avec "(⭐)" car il n'est pas stable.
      </p>

      {/* Formats Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-xl w-[95vw] bg-background/95 backdrop-blur-2xl border-white/10 p-6">
          <DialogHeader className="pr-6">
            <DialogTitle className="leading-tight break-words text-left">{selectedResult?.title}</DialogTitle>
            <DialogDescription className="text-left">Choisissez le format de téléchargement</DialogDescription>
          </DialogHeader>

          {isLoadingFormats ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-4" />
              <p className="text-muted-foreground">Analyse des formats disponibles...</p>
            </div>
          ) : (
            <div className="space-y-6 py-4">
              {/* Filter Radio Group */}
              <fieldset className="p-4 border border-white/10 rounded-lg bg-black/5">
                <legend className="px-2 text-sm font-medium text-muted-foreground text-left">Type de fichier</legend>
                <RadioGroup 
                  value={formatFilter} 
                  onValueChange={(val) => setFormatFilter(val as any)}
                  className="flex gap-6 mt-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="both" id="both" />
                    <Label htmlFor="both">Tous</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="audio" id="audio" />
                    <Label htmlFor="audio" className="flex items-center gap-1"><Music className="w-4 h-4"/> Audio</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="video" id="video" />
                    <Label htmlFor="video" className="flex items-center gap-1"><Video className="w-4 h-4"/> Vidéo</Label>
                  </div>
                </RadioGroup>
              </fieldset>

              {/* Formats List */}
              <div className="max-h-[45vh] overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {filteredFormats.map((f) => {
                  const isCombined = f.format_id.includes('+') || f.format_id.includes('best');
                  const isAudio = f.resolution === 'audio only' || f.type === 'Audio seul';
                  
                  return (
                    <div 
                      key={f.format_id}
                      onClick={() => setSelectedFormatId(f.format_id)}
                      className={`group flex items-start gap-4 p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                        selectedFormatId === f.format_id 
                          ? 'border-indigo-500 bg-indigo-500/10 shadow-[0_0_20px_rgba(99,102,241,0.15)]' 
                          : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10'
                      }`}
                    >
                      <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${
                        selectedFormatId === f.format_id ? 'bg-indigo-500 text-white' : 'bg-white/5 text-muted-foreground'
                      }`}>
                        {isAudio ? <Music className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                      </div>

                      <div className="min-w-0 flex-1 text-left">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-bold text-sm tracking-tight uppercase">{f.ext}</span>
                          {f.resolution && (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              isCombined ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/20' : 'bg-white/10 text-muted-foreground'
                            }`}>
                              {f.resolution}
                            </span>
                          )}
                          {isCombined && (
                            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-500 text-[10px] font-bold rounded border border-amber-500/20">
                              FUSION AUDIO+VIDÉO
                            </span>
                          )}
                        </div>
                        
                        {f.note && (
                          <div className="text-xs text-muted-foreground/80 leading-relaxed group-hover:text-muted-foreground transition-colors">
                            {f.note}
                          </div>
                        )}
                      </div>

                      {(f.filesize || f.filesize_str) && (
                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-indigo-400/80 mb-1">
                            {f.filesize_str || `${(f.filesize! / 1024 / 1024).toFixed(1)} MB`}
                          </div>
                          {f.fps && <div className="text-[10px] text-muted-foreground/50">{f.fps} FPS</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
                {filteredFormats.length === 0 && (
                  <div className="text-center py-12 bg-white/5 rounded-xl border border-dashed border-white/10">
                    <Music className="w-12 h-12 mx-auto mb-4 opacity-20" />
                    <p className="text-muted-foreground">Aucun format ne correspond à ce filtre.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isDownloading}>Annuler</Button>
            <Button 
              disabled={!selectedFormatId || isDownloading || isLoadingFormats} 
              onClick={handleDownload}
              className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[120px]"
            >
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Télécharger'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Toaster />
    </div>
  );
}
