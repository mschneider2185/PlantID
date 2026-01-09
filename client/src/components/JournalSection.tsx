import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  BookOpen, 
  MapPin, 
  AlertCircle, 
  Pill, 
  Eye,
  Camera,
  X,
  Trash2,
  Sun,
  Droplets
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface JournalEntry {
  id: string;
  plantId: string;
  entryType: string;
  title: string | null;
  notes: string | null;
  imageUrl: string | null;
  details: Record<string, unknown> | null;
  recordedAt: string;
}

interface CareActivity {
  id: string;
  activityType: string;
  notes: string | null;
  performedAt: string;
}

interface JournalSectionProps {
  plantId: string;
}

const entryTypeConfig = {
  environment_change: { 
    label: "Environment", 
    icon: MapPin, 
    color: "text-blue-500",
    bgColor: "bg-blue-500/10"
  },
  health_issue: { 
    label: "Health Issue", 
    icon: AlertCircle, 
    color: "text-red-500",
    bgColor: "bg-red-500/10"
  },
  treatment: { 
    label: "Treatment", 
    icon: Pill, 
    color: "text-green-500",
    bgColor: "bg-green-500/10"
  },
  observation: { 
    label: "Observation", 
    icon: Eye, 
    color: "text-purple-500",
    bgColor: "bg-purple-500/10"
  },
};

const careActivityConfig: Record<string, { label: string; color: string }> = {
  watering: { label: "Watered", color: "text-blue-500" },
  fertilizing: { label: "Fertilized", color: "text-amber-500" },
  repotting: { label: "Repotted", color: "text-orange-500" },
  pruning: { label: "Pruned", color: "text-green-500" },
  pest_treatment: { label: "Pest Treatment", color: "text-red-500" },
};

export default function JournalSection({ plantId }: JournalSectionProps) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [showCareActivities, setShowCareActivities] = useState(true);
  const [selectedType, setSelectedType] = useState<string>("observation");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [envLocation, setEnvLocation] = useState("");
  const [envLightLevel, setEnvLightLevel] = useState("");
  const [envTempNotes, setEnvTempNotes] = useState("");
  const [envHumidityNotes, setEnvHumidityNotes] = useState("");

  const [healthSymptom, setHealthSymptom] = useState("");
  const [healthSeverity, setHealthSeverity] = useState("");
  const [healthStatus, setHealthStatus] = useState("active");
  const [healthCause, setHealthCause] = useState("");

  const [treatmentType, setTreatmentType] = useState("");
  const [treatmentProduct, setTreatmentProduct] = useState("");
  const [treatmentOutcome, setTreatmentOutcome] = useState("pending");

  const [obsMood, setObsMood] = useState("");

  const { data: entries = [], isLoading } = useQuery<JournalEntry[]>({
    queryKey: ["/api/plants", plantId, "journal", filter],
    queryFn: async () => {
      const url = filter === "all" 
        ? `/api/plants/${plantId}/journal`
        : `/api/plants/${plantId}/journal?type=${filter}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch journal entries");
      return res.json();
    },
  });

  const { data: careActivities = [] } = useQuery<CareActivity[]>({
    queryKey: ["/api/plants", plantId, "care-activities"],
    queryFn: async () => {
      const res = await fetch(`/api/plants/${plantId}/care-activities`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch care activities");
      return res.json();
    },
    enabled: showCareActivities,
  });

  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(`/api/plants/${plantId}/journal`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create journal entry");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId, "journal"] });
      toast({ title: "Journal entry added" });
      resetForm();
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: "Failed to add entry", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/journal/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId, "journal"] });
      toast({ title: "Entry deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete entry", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setTitle("");
    setNotes("");
    setSelectedImage(null);
    setImagePreview(null);
    setEnvLocation("");
    setEnvLightLevel("");
    setEnvTempNotes("");
    setEnvHumidityNotes("");
    setHealthSymptom("");
    setHealthSeverity("");
    setHealthStatus("active");
    setHealthCause("");
    setTreatmentType("");
    setTreatmentProduct("");
    setTreatmentOutcome("pending");
    setObsMood("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const buildDetails = () => {
    switch (selectedType) {
      case "environment_change":
        return {
          type: "environment_change" as const,
          ...(envLocation && { location: envLocation }),
          ...(envLightLevel && { lightLevel: envLightLevel }),
          ...(envTempNotes && { temperatureNotes: envTempNotes }),
          ...(envHumidityNotes && { humidityNotes: envHumidityNotes }),
        };
      case "health_issue":
        return {
          type: "health_issue" as const,
          ...(healthSymptom && { symptom: healthSymptom }),
          ...(healthSeverity && { severity: healthSeverity }),
          ...(healthStatus && { status: healthStatus }),
          ...(healthCause && { suspectedCause: healthCause }),
        };
      case "treatment":
        return {
          type: "treatment" as const,
          ...(treatmentType && { treatmentType }),
          ...(treatmentProduct && { productUsed: treatmentProduct }),
          ...(treatmentOutcome && { outcomeStatus: treatmentOutcome }),
        };
      case "observation":
        return {
          type: "observation" as const,
          ...(obsMood && { mood: obsMood }),
        };
      default:
        return undefined;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append("entryType", selectedType);
    if (title) formData.append("title", title);
    if (notes) formData.append("notes", notes);
    if (selectedImage) formData.append("image", selectedImage);
    
    const details = buildDetails();
    if (details) formData.append("details", JSON.stringify(details));
    
    createMutation.mutate(formData);
  };

  const combinedTimeline = [
    ...entries.map(e => ({ ...e, itemType: 'journal' as const, timestamp: new Date(e.recordedAt) })),
    ...(showCareActivities ? careActivities.map(a => ({ 
      ...a, 
      itemType: 'care' as const, 
      timestamp: new Date(a.performedAt) 
    })) : []),
  ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-24" />
        </div>
        <Skeleton className="h-32" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          Plant Journal
        </h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-journal">
              <Plus className="h-4 w-4 mr-1" />
              Add Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Journal Entry</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Entry Type</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {Object.entries(entryTypeConfig).map(([type, config]) => (
                    <Button
                      key={type}
                      type="button"
                      variant={selectedType === type ? "default" : "outline"}
                      className="justify-start"
                      onClick={() => setSelectedType(type)}
                      data-testid={`button-type-${type}`}
                    >
                      <config.icon className="h-4 w-4 mr-2" />
                      {config.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="title">Title (optional)</Label>
                <Input
                  id="title"
                  placeholder="Brief summary..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  data-testid="input-journal-title"
                />
              </div>

              {selectedType === "environment_change" && (
                <div className="space-y-3 p-3 border rounded-lg">
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      placeholder="e.g., Moved to living room window"
                      value={envLocation}
                      onChange={(e) => setEnvLocation(e.target.value)}
                      data-testid="input-env-location"
                    />
                  </div>
                  <div>
                    <Label>Light Level</Label>
                    <Select value={envLightLevel} onValueChange={setEnvLightLevel}>
                      <SelectTrigger data-testid="select-light-level">
                        <SelectValue placeholder="Select light level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low light</SelectItem>
                        <SelectItem value="medium">Medium light</SelectItem>
                        <SelectItem value="bright">Bright indirect</SelectItem>
                        <SelectItem value="direct">Direct sunlight</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="temp">Temperature notes</Label>
                      <Input
                        id="temp"
                        placeholder="e.g., Near AC vent"
                        value={envTempNotes}
                        onChange={(e) => setEnvTempNotes(e.target.value)}
                        data-testid="input-env-temp"
                      />
                    </div>
                    <div>
                      <Label htmlFor="humidity">Humidity notes</Label>
                      <Input
                        id="humidity"
                        placeholder="e.g., Added humidifier"
                        value={envHumidityNotes}
                        onChange={(e) => setEnvHumidityNotes(e.target.value)}
                        data-testid="input-env-humidity"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedType === "health_issue" && (
                <div className="space-y-3 p-3 border rounded-lg">
                  <div>
                    <Label htmlFor="symptom">Symptom</Label>
                    <Input
                      id="symptom"
                      placeholder="e.g., Yellow leaves, brown spots"
                      value={healthSymptom}
                      onChange={(e) => setHealthSymptom(e.target.value)}
                      data-testid="input-health-symptom"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Severity</Label>
                      <Select value={healthSeverity} onValueChange={setHealthSeverity}>
                        <SelectTrigger data-testid="select-severity">
                          <SelectValue placeholder="Select severity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mild">Mild</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="severe">Severe</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Status</Label>
                      <Select value={healthStatus} onValueChange={setHealthStatus}>
                        <SelectTrigger data-testid="select-status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="monitoring">Monitoring</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="cause">Suspected Cause</Label>
                    <Input
                      id="cause"
                      placeholder="e.g., Overwatering, pests"
                      value={healthCause}
                      onChange={(e) => setHealthCause(e.target.value)}
                      data-testid="input-health-cause"
                    />
                  </div>
                </div>
              )}

              {selectedType === "treatment" && (
                <div className="space-y-3 p-3 border rounded-lg">
                  <div>
                    <Label htmlFor="treatmentType">Treatment Type</Label>
                    <Input
                      id="treatmentType"
                      placeholder="e.g., Neem oil spray, root trim"
                      value={treatmentType}
                      onChange={(e) => setTreatmentType(e.target.value)}
                      data-testid="input-treatment-type"
                    />
                  </div>
                  <div>
                    <Label htmlFor="product">Product Used</Label>
                    <Input
                      id="product"
                      placeholder="e.g., Brand name, DIY mix"
                      value={treatmentProduct}
                      onChange={(e) => setTreatmentProduct(e.target.value)}
                      data-testid="input-treatment-product"
                    />
                  </div>
                  <div>
                    <Label>Outcome</Label>
                    <Select value={treatmentOutcome} onValueChange={setTreatmentOutcome}>
                      <SelectTrigger data-testid="select-outcome">
                        <SelectValue placeholder="Select outcome" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="improved">Improved</SelectItem>
                        <SelectItem value="no_change">No Change</SelectItem>
                        <SelectItem value="worsened">Worsened</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {selectedType === "observation" && (
                <div className="space-y-3 p-3 border rounded-lg">
                  <div>
                    <Label>Overall Status</Label>
                    <Select value={obsMood} onValueChange={setObsMood}>
                      <SelectTrigger data-testid="select-mood">
                        <SelectValue placeholder="How is the plant doing?" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="thriving">Thriving</SelectItem>
                        <SelectItem value="stable">Stable</SelectItem>
                        <SelectItem value="struggling">Struggling</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Additional details..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="resize-none"
                  data-testid="input-journal-notes"
                />
              </div>

              <div>
                <Label>Photo (optional)</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  data-testid="input-journal-image"
                />
                {imagePreview ? (
                  <div className="relative mt-2">
                    <img src={imagePreview} alt="Preview" className="w-full h-32 object-cover rounded-lg" />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      className="absolute top-2 right-2"
                      onClick={() => {
                        setSelectedImage(null);
                        setImagePreview(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      data-testid="button-remove-journal-image"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full mt-2"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-select-journal-image"
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    Add Photo
                  </Button>
                )}
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={createMutation.isPending}
                data-testid="button-submit-journal"
              >
                {createMutation.isPending ? "Saving..." : "Save Entry"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-2">
        <Tabs value={filter} onValueChange={setFilter} className="w-full sm:w-auto">
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="all" className="text-xs" data-testid="tab-filter-all">All</TabsTrigger>
            <TabsTrigger value="environment_change" className="text-xs" data-testid="tab-filter-env">
              <MapPin className="h-3 w-3 mr-1" />Env
            </TabsTrigger>
            <TabsTrigger value="health_issue" className="text-xs" data-testid="tab-filter-health">
              <AlertCircle className="h-3 w-3 mr-1" />Health
            </TabsTrigger>
            <TabsTrigger value="treatment" className="text-xs" data-testid="tab-filter-treatment">
              <Pill className="h-3 w-3 mr-1" />Treat
            </TabsTrigger>
            <TabsTrigger value="observation" className="text-xs" data-testid="tab-filter-obs">
              <Eye className="h-3 w-3 mr-1" />Obs
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Switch
            id="show-care"
            checked={showCareActivities}
            onCheckedChange={setShowCareActivities}
            data-testid="switch-show-care"
          />
          <Label htmlFor="show-care" className="text-xs text-muted-foreground">
            Show care activities
          </Label>
        </div>
      </div>

      {combinedTimeline.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <BookOpen className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No journal entries yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Track environment changes, health issues, and observations
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {combinedTimeline.map((item) => {
            if (item.itemType === 'care') {
              const config = careActivityConfig[item.activityType] || { label: item.activityType, color: "text-muted-foreground" };
              return (
                <Card key={`care-${item.id}`} className="opacity-75" data-testid={`care-activity-${item.id}`}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Droplets className={`h-4 w-4 ${config.color}`} />
                      <span className="text-sm font-medium">{config.label}</span>
                      {item.notes && <span className="text-sm text-muted-foreground">- {item.notes}</span>}
                      <span className="text-xs text-muted-foreground ml-auto">
                        {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            }

            const entry = item as JournalEntry & { itemType: 'journal'; timestamp: Date };
            const config = entryTypeConfig[entry.entryType as keyof typeof entryTypeConfig] || entryTypeConfig.observation;
            const Icon = config.icon;

            return (
              <Card key={`journal-${entry.id}`} data-testid={`journal-entry-${entry.id}`}>
                <CardContent className="pt-4">
                  <div className="flex gap-3">
                    {entry.imageUrl && (
                      <img 
                        src={entry.imageUrl} 
                        alt="Journal photo" 
                        className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary" className={`${config.bgColor} ${config.color} border-0`}>
                            <Icon className="h-3 w-3 mr-1" />
                            {config.label}
                          </Badge>
                          {entry.title && <span className="font-medium">{entry.title}</span>}
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 flex-shrink-0"
                          onClick={() => deleteMutation.mutate(entry.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-journal-${entry.id}`}
                        >
                          <Trash2 className="h-3 w-3 text-muted-foreground" />
                        </Button>
                      </div>

                      {entry.details && (
                        <div className="flex flex-wrap gap-2 mt-2 text-xs">
                          {entry.entryType === "environment_change" && (
                            <>
                              {(entry.details as any).location && (
                                <span className="text-muted-foreground">
                                  <MapPin className="h-3 w-3 inline mr-1" />
                                  {(entry.details as any).location}
                                </span>
                              )}
                              {(entry.details as any).lightLevel && (
                                <span className="text-muted-foreground">
                                  <Sun className="h-3 w-3 inline mr-1" />
                                  {(entry.details as any).lightLevel}
                                </span>
                              )}
                            </>
                          )}
                          {entry.entryType === "health_issue" && (
                            <>
                              {(entry.details as any).symptom && (
                                <span className="text-muted-foreground">{(entry.details as any).symptom}</span>
                              )}
                              {(entry.details as any).severity && (
                                <Badge variant="outline" className="text-xs">
                                  {(entry.details as any).severity}
                                </Badge>
                              )}
                              {(entry.details as any).status && (
                                <Badge 
                                  variant={(entry.details as any).status === 'resolved' ? 'default' : 'secondary'}
                                  className="text-xs"
                                >
                                  {(entry.details as any).status}
                                </Badge>
                              )}
                            </>
                          )}
                          {entry.entryType === "treatment" && (
                            <>
                              {(entry.details as any).treatmentType && (
                                <span className="text-muted-foreground">{(entry.details as any).treatmentType}</span>
                              )}
                              {(entry.details as any).outcomeStatus && (
                                <Badge variant="outline" className="text-xs">
                                  {(entry.details as any).outcomeStatus}
                                </Badge>
                              )}
                            </>
                          )}
                          {entry.entryType === "observation" && (entry.details as any).mood && (
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${
                                (entry.details as any).mood === 'thriving' ? 'text-green-500' :
                                (entry.details as any).mood === 'struggling' ? 'text-red-500' : ''
                              }`}
                            >
                              {(entry.details as any).mood}
                            </Badge>
                          )}
                        </div>
                      )}

                      {entry.notes && (
                        <p className="text-sm mt-2">{entry.notes}</p>
                      )}

                      <p className="text-xs text-muted-foreground mt-2">
                        {formatDistanceToNow(entry.timestamp, { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
