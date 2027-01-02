package io.github.pappamap70dot.ernaehrungskompass;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Gibt der Kamera-App genau eine Datei zum Hineinschreiben. Das Foto wird nach dem Einlesen gelöscht. */
public class FotoProvider extends ContentProvider {
    static final Uri ORT = Uri.parse("content://io.github.pappamap70dot.ernaehrungskompass.foto/essen.jpg");
    static File datei(Context c) { return new File(c.getCacheDir(), "essen.jpg"); }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/jpeg"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String modus) throws FileNotFoundException {
        if (!ORT.equals(u)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(datei(getContext()), ParcelFileDescriptor.parseMode(modus));
    }
    @Override public Cursor query(Uri u, String[] spalten, String s, String[] a, String o) {
        MatrixCursor m = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
        m.addRow(new Object[] { "essen.jpg", datei(getContext()).length() });
        return m;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
