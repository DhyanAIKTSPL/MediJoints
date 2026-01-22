
export const MapPlaceholder = () => {
    return (
        <div className="w-full h-[400px] bg-slate-200 rounded-xl flex items-center justify-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-[url('https://maps.googleapis.com/maps/api/staticmap?center=12.9716,77.5946&zoom=13&size=800x400&sensor=false&key=')] opacity-20 bg-center bg-cover" />

            <div className="z-10 text-center p-6 bg-white/90 backdrop-blur rounded-lg shadow-lg">
                <div className="bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full text-sm font-semibold mb-3 inline-block">
                    Development Mode
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Google Maps Integration</h3>
                <p className="text-slate-600 max-w-sm">
                    Map visualization is disabled because no API Key was provided.
                    Once added to <code>src/config.ts</code>, the real map will appear here.
                </p>
            </div>
        </div>
    );
};
